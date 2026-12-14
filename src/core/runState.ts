import { anteTable, catalog, validateCatalogs } from './catalog';
import { resolveRoll } from './chainResolver';
import { placement, type Link } from './board';
import { seeded } from './rng';

validateCatalogs();
export const quotas = anteTable.slice(0,3);
export const coilRanks = [1,2] as const;
export type CoilRank = typeof coilRanks[number];
export const boardIds = ['brd_classic','brd_vipers'] as const;
export type BoardId = typeof boardIds[number];
function layout(id:BoardId = 'brd_classic') {
  const board = catalog.boards.find(b => b.id === id);
  if (!boardIds.includes(id) || !board || board.grid_size !== 10 || !Array.isArray(board.ladders) || !Array.isArray(board.snakes)) throw new Error('Unsupported starter board');
  return {...board,ladders:board.ladders,snakes:board.snakes};
}
const rung = catalog.ladders.find(l => l.id === 'lad_wooden')!;
const adder = catalog.snakes.find(s => s.id === 'snk_garden')!;
const dieIds = ['die_standard','die_evens','die_odds'] as const;
export type DieId = typeof dieIds[number];
export const dice = dieIds.map(id => {
  const die = catalog.dice.find(d => d.id === id);
  if (!die || die.effect_type !== 'standard' || !die.faces.every(f => Number.isInteger(f) && Number(f) >= 1 && Number(f) <= 6)) throw new Error('Unsupported die: ' + id);
  return {id,name:die.name,cost:die.cost,faces:die.faces.map(Number),special:die.special};
});
function startingBag(boardId?:BoardId):DieId[] {
  return layout(boardId).dice.map(id => {
    const die = dice.find(d => d.id === id);
    if (!die) throw new Error('Unsupported starting die: ' + id);
    return die.id;
  });
}
export const blinds = ['Small Blind','Big Blind','Boss Blind'] as const;
export const playableBossIds = ['boss_short_board','boss_heavy_dice','boss_chain_dampener','boss_short_fuse','boss_quicksand','boss_parity_lock'] as const;
const playableBosses = playableBossIds.map(id => catalog.bosses.find(b => b.id === id)!);
const bossOrder = playableBosses.slice(0,3);
export const bosses = bossOrder.map(b => b.name);
export type Run = {
  seed:string;
  boardId?:BoardId;
  coilRank?:CoilRank;
  singleLink?:boolean;
  shuffle?:boolean;
  lastLinkStage?:number;
  dieId?:DieId;
  bag?:DieId[];
  draws:number;
  stage:number;
  tile:number;
  rolls:number;
  nudges:number;
  total:number;
  gold:number;
  maxChain:number;
  links:Link[];
  pending:number|null;
  phase:'board'|'shop'|'lost'|'won'
};
export const dieBag = (s:Run):DieId[] => s.bag ?? startingBag(s.boardId);
export const activeDie = (s:Run) => dice.find(d => d.id === s.dieId) ?? dice[0];

export function equipDie(s:Run,id:DieId):Run {
  if (s.phase !== 'board' || s.rolls < 1 || s.pending !== null || !dieBag(s).includes(id) || id === activeDie(s).id) return s;
  return {...s,dieId:id};
}

export function buyDie(s:Run,id:DieId) {
  if (s.phase !== 'shop') return {error:'The shop is closed'};
  const die = dice.find(d => d.id === id);
  if (!die) return {error:'Unknown die'};
  const bag = dieBag(s);
  if (bag.includes(id)) return {error:'Already in your bag'};
  if (bag.length >= 3) return {error:'Your dice bag is full'};
  if (s.gold < die.cost) return {error:'Need ' + die.cost + ' gold'};
  return {next:{...s,gold:s.gold-die.cost,bag:[...bag,id]}};
}
export function activeBoss(s:Run) {
  const index = Math.floor(s.stage / 3);
  if (!s.shuffle || index === 0) return bossOrder[index];
  const choose = seeded(s.seed,'boss');
  const hourglass = choose() < .5;
  const mire = choose() < .5;
  if (index === 1 && hourglass) return playableBosses[3];
  if (index === 2 && choose() < 1/3) return playableBosses[5];
  if (index === 2 && mire) return playableBosses[4];
  return bossOrder[index];
}
function currentRule(s:Run) {
  return s.stage % 3 === 2 ? activeBoss(s) : undefined;
}
export const rollLimit = (s:Run) => layout(s.boardId).base_rolls + (currentRule(s)?.params.roll_delta ?? 0);
export const goalTile = (s:Run) => currentRule(s)?.params.goal_tile ?? layout(s.boardId).goal_tile;

function adjustedFace(s:Run, raw:number) {
  const rule = currentRule(s);
  if (rule?.id !== 'boss_heavy_dice') return raw;
  return Math.max(rule.params.min_positive ?? 1, raw + (rule.params.positive_delta ?? -1));
}
export function initial(seed:string,boardId:BoardId = 'brd_classic',coilRank:CoilRank = 1,singleLink = false,shuffle = false):Run {
  if (typeof shuffle !== 'boolean') throw new Error('Invalid boss shuffle');
  if (!coilRanks.includes(coilRank)) throw new Error('Unsupported Coil rank');
  if (typeof singleLink !== 'boolean' || (singleLink && coilRank !== 2)) throw new Error('Single-link play requires Bronze');
  const board = layout(boardId);
  const links:Link[] = [
    ...board.ladders.map(([from,to,id],i) => ({id:'lad-'+i,kind:'ladder' as const,from:Number(from),to:Number(to),rate:catalog.ladders.find(l => l.id === id)!.base_rate})),
    ...board.snakes.map(([from,to,id],i) => ({id:'snk-'+i,kind:'snake' as const,from:Number(from),to:Number(to),mult:catalog.snakes.find(s => s.id === id)!.mult}))
  ];
  return {
    ...(coilRank === 1 ? {} : {coilRank}),
    ...(singleLink ? {singleLink} : {}),
    ...(shuffle ? {shuffle} : {}),
    seed,boardId,bag:startingBag(boardId),dieId:'die_standard',draws:0,stage:0,tile:1,rolls:board.base_rolls,nudges:board.base_nudges,total:0,
    gold:board.start_gold,maxChain:0,links,pending:null,phase:'board'
  };
}
export function quota(s:Run) {
  const blind = s.stage % 3;
  const base = quotas[Math.floor(s.stage / 3)][blind];
  const modifiers = catalog.ranks[(s.coilRank ?? 1)-1].cumulative_modifiers;
  const bossFactor = blind === 2 ? modifiers.boss_quota_mult * (currentRule(s)?.params.quota_mult ?? 1) : 1;
  return Math.ceil(base * modifiers.all_quota_mult * bossFactor);
}
export function reward(s:Run) {
  const overkill = s.total >= quota(s)*5 ? 2 : s.total >= quota(s)*2 ? 1 : 0;
  return quotas[Math.floor(s.stage / 3)][3] + s.stage % 3 + Math.min(5,Math.floor(s.gold / 5)) + overkill;
}
function settleBlind(s:Run):Run {
  const phase = s.total < quota(s) ? 'lost' : s.stage === quotas.length * 3 - 1 ? 'won' : 'shop';
  return {...s,rolls:0,phase,gold:s.gold + (phase === 'shop' ? reward(s) : 0)};
}
export const canCashOut = (s:Run) => s.phase === 'board' && s.pending === null && s.rolls > 0 && s.total >= 5 * quota(s);
export const cashOut = (s:Run):Run => canCashOut(s) ? settleBlind(s) : s;
export function roll(s:Run):Run {
  if (s.phase !== 'board' || s.pending !== null || s.rolls < 1) return s;
  const rng = seeded(s.seed,'dice');
  for(let i=0;i<s.draws;i++) rng();
  const {faces} = activeDie(s);
  const raw = faces[Math.floor(rng() * faces.length)];
  const pending = adjustedFace(s,raw);
  return {...s,draws:s.draws+1,pending};
}
export function resolveMove(s:Run,tile:number,step:number) {
  const id = currentRule(s)?.id;
  const boss = id === 'boss_chain_dampener' ? 'dampener' : id === 'boss_quicksand' ? 'mire' : undefined;
  const links = id === 'boss_parity_lock' ? s.links.filter(link=>link.kind !== 'snake' || link.from % 2 !== 0) : s.links;
  return resolveRoll({tile,steps:[step],links,boss,goal:goalTile(s)});
}
export function commit(s:Run, nudge:-1|0|1) {
  if (s.pending === null || s.rolls < 1 || s.phase !== 'board') return null;
  if (![-1,0,1].includes(nudge) || Math.abs(nudge) > s.nudges) return null;
  if (s.pending+nudge < 1 || s.pending+nudge > 6) return null;
  const result = resolveMove(s,s.tile,s.pending+nudge);
  const next:Run = {
    ...s,pending:null,rolls:result.finished?0:s.rolls-1,nudges:Math.max(0,s.nudges-Math.abs(nudge)-Number(result.mire)),
    tile:result.tile,total:s.total+result.score,maxChain:Math.max(s.maxChain,result.chain)
  };
  return {next:next.rolls ? next : settleBlind(next),result};
}
export const shopLinkSpent = (s:Run) => s.phase === 'shop' && !!s.singleLink && s.lastLinkStage === s.stage;
export function buy(s:Run,kind:Link['kind'],from:number,to:number) {
  if (shopLinkSpent(s)) return {error:'One link per shop. You can still buy dice.'};
  const link:Link = kind==='ladder'
    ? {id:'bought-'+s.links.length,kind,from,to,rate:rung.base_rate,min:rung.min_span,max:rung.max_span}
    : {id:'bought-'+s.links.length,kind,from,to,mult:adder.mult,min:adder.min_drop,max:adder.max_drop};
  const cost = kind === 'ladder' ? rung.cost : adder.cost;
  const error = s.phase !== 'shop' ? 'The shop is closed' : s.gold < cost ? 'Need ' + cost + ' gold' : placement(link,s.links,layout(s.boardId).goal_tile);
  return error ? {error} : {next:{...s,...(s.singleLink ? {lastLinkStage:s.stage} : {}),links:[...s.links,link],gold:s.gold-cost}};
}
export function advance(s:Run):Run {
  if (s.phase !== 'shop' || s.stage >= quotas.length * 3 - 1) return s;
  const next = {...s,stage:s.stage+1};
  return {...next,phase:'board',tile:1,total:0,rolls:rollLimit(next),nudges:layout(s.boardId).base_nudges,pending:null};
}

export function previewOdds(s: Run) {
  if (s.phase !== 'board' || s.rolls < 1) return [];
  const faces = s.pending === null ? activeDie(s).faces.map(raw => adjustedFace(s,raw)) : [s.pending];
  return Array.from(new Set(faces)).map(face => ({
    face,
    probability: faces.filter(n => n === face).length / faces.length,
    landing: Math.min(s.tile + face, goalTile(s)),
    result: commit({...s,pending:face},0)!.result
  }));
}
