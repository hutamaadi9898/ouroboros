import { anteTable, catalog, validateCatalogs } from './catalog';
import { resolveRoll } from './chainResolver';
import { placement, type Link } from './board';
import { seeded } from './rng';

validateCatalogs();
export const quotas = anteTable.slice(0,3);
export const boardIds = ['brd_classic','brd_vipers'] as const;
export type BoardId = typeof boardIds[number];
function layout(id:BoardId = 'brd_classic') {
  const board = catalog.boards.find(b => b.id === id);
  if (!boardIds.includes(id) || !board || board.grid_size !== 10 || !Array.isArray(board.ladders) || !Array.isArray(board.snakes)) throw new Error('Unsupported starter board');
  return {...board,ladders:board.ladders,snakes:board.snakes};
}
const rung = catalog.ladders.find(l => l.id === 'lad_wooden')!;
const adder = catalog.snakes.find(s => s.id === 'snk_garden')!;
const standard = catalog.dice.find(d => d.id === 'die_standard')!;
export const blinds = ['Small Blind','Big Blind','Boss Blind'] as const;
const bossOrder = ['boss_short_board','boss_heavy_dice','boss_chain_dampener'].map(id => catalog.bosses.find(b => b.id === id)!);
export const bosses = bossOrder.map(b => b.name);
export type Run = {
  seed:string;
  boardId?:BoardId;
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
export const activeBoss = (s:Run) => bossOrder[Math.floor(s.stage / 3)];
function currentRule(s:Run) {
  return s.stage % 3 === 2 ? activeBoss(s) : undefined;
}
export const goalTile = (s:Run) => currentRule(s)?.params.goal_tile ?? layout(s.boardId).goal_tile;

function adjustedFace(s:Run, raw:number) {
  const rule = currentRule(s);
  if (rule?.id !== 'boss_heavy_dice') return raw;
  return Math.max(rule.params.min_positive ?? 1, raw + (rule.params.positive_delta ?? -1));
}
export function initial(seed:string,boardId:BoardId = 'brd_classic'):Run {
  const board = layout(boardId);
  const links:Link[] = [
    ...board.ladders.map(([from,to,id],i) => ({id:'lad-'+i,kind:'ladder' as const,from:Number(from),to:Number(to),rate:catalog.ladders.find(l => l.id === id)!.base_rate})),
    ...board.snakes.map(([from,to,id],i) => ({id:'snk-'+i,kind:'snake' as const,from:Number(from),to:Number(to),mult:catalog.snakes.find(s => s.id === id)!.mult}))
  ];
  return {
    seed,boardId,draws:0,stage:0,tile:1,rolls:board.base_rolls,nudges:board.base_nudges,total:0,
    gold:board.start_gold,maxChain:0,links,pending:null,phase:'board'
  };
}
export const quota = (s:Run) => quotas[Math.floor(s.stage / 3)][s.stage % 3];
export function reward(s:Run) {
  const overkill = s.total >= quota(s)*5 ? 2 : s.total >= quota(s)*2 ? 1 : 0;
  return quotas[Math.floor(s.stage / 3)][3] + s.stage % 3 + Math.min(5,Math.floor(s.gold / 5)) + overkill;
}
export function roll(s:Run):Run {
  if (s.phase !== 'board' || s.pending !== null || s.rolls < 1) return s;
  const rng = seeded(s.seed,'dice');
  for(let i=0;i<s.draws;i++) rng();
  const raw = Number(standard.faces[Math.floor(rng() * standard.faces.length)]);
  const pending = adjustedFace(s,raw);
  return {...s,draws:s.draws+1,pending};
}
export function commit(s:Run, nudge:-1|0|1) {
  if (s.pending === null || s.rolls < 1 || s.phase !== 'board') return null;
  if (![-1,0,1].includes(nudge) || Math.abs(nudge) > s.nudges) return null;
  if (s.pending+nudge < 1 || s.pending+nudge > 6) return null;
  const boss = currentRule(s)?.id === 'boss_chain_dampener' ? 'dampener' : undefined;
  const result = resolveRoll({tile:s.tile,steps:[s.pending+nudge],links:s.links,boss,goal:goalTile(s)});
  const next:Run = {
    ...s,pending:null,rolls:result.finished?0:s.rolls-1,nudges:Math.max(0,s.nudges-Math.abs(nudge)-Number(result.mire)),
    tile:result.tile,total:s.total+result.score,maxChain:Math.max(s.maxChain,result.chain)
  };
  if (!next.rolls) {
    next.phase = next.total < quota(next) ? 'lost' : next.stage === quotas.length * 3 - 1 ? 'won' : 'shop';
    if (next.phase === 'shop') next.gold += reward(next);
  }
  return {next,result};
}
export function buy(s:Run,kind:Link['kind'],from:number,to:number) {
  const link:Link = kind==='ladder'
    ? {id:'bought-'+s.links.length,kind,from,to,rate:rung.base_rate,min:rung.min_span,max:rung.max_span}
    : {id:'bought-'+s.links.length,kind,from,to,mult:adder.mult,min:adder.min_drop,max:adder.max_drop};
  const cost = kind === 'ladder' ? rung.cost : adder.cost;
  const error = s.phase !== 'shop' ? 'The shop is closed' : s.gold < cost ? 'Need ' + cost + ' gold' : placement(link,s.links,layout(s.boardId).goal_tile);
  return error ? {error} : {next:{...s,links:[...s.links,link],gold:s.gold-cost}};
}
export function advance(s:Run):Run {
  const board = layout(s.boardId);
  return s.phase === 'shop' && s.stage < quotas.length * 3 - 1 ? {...s,phase:'board',stage:s.stage+1,tile:1,total:0,rolls:board.base_rolls,nudges:board.base_nudges,pending:null} : s;
}

export function previewOdds(s: Run) {
  if (s.phase !== 'board' || s.rolls < 1) return [];
  const faces = s.pending === null ? standard.faces.map(raw => adjustedFace(s,Number(raw))) : [s.pending];
  return Array.from(new Set(faces)).map(face => ({
    face,
    probability: faces.filter(n => n === face).length / faces.length,
    landing: Math.min(s.tile + face, goalTile(s)),
    result: commit({...s,pending:face},0)!.result
  }));
}
