import { duringLoad } from './ui/titleLoading';
import { connectGamepad } from './ui/titleGamepad';
import { printMark } from './ui/titleMark';
import type { BoardScene } from './scenes/BoardScene';
import { readMeta, recordProgress, unlockedCoil } from './core/metaProfile';
import { previewPlacement } from './core/shopPreview';
import { activeDie, buyDie, canCashOut, cashOut, shopLinkSpent, dice, dieBag, equipDie, activeBoss, advance, blinds, buy, commit, goalTile, initial, previewOdds, quota, resolveMove, roll, type BoardId, type CoilRank, type Run } from './core/runState';
import { loadRun, saveRun } from './core/saveManager';
import { coordinates, type Link } from './core/board';
import type { Event } from './core/chainResolver';
import { synth } from './audio/sfxSynth';

const el = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T;
const button = (id:string) => el<HTMLButtonElement>(id);
const fmt = (n:number) => n.toLocaleString('en-US');
const plural = (n:number,unit:string) => fmt(n)+' '+unit+(n===1?'':'s');
const factor = (n:number) => n===Number(n.toFixed(4))?String(n):'≈'+Number(n.toFixed(4));
const tell = (message:string) => {if(el('announce').textContent!==message)el('announce').textContent=message};
const text = (id:string,value:string|number) => {el(id).textContent=String(value)};
const html = (id:string,value:string) => {el(id).innerHTML=value};
const icon = (name:string) => import.meta.env.BASE_URL+'assets/edition/'+name.replaceAll('_','-')+'.svg';
const artwork = (name:string) => '<img src="'+icon(name)+'" alt="" width="32" height="32">';
const dialog = el<HTMLDialogElement>('dialog');
const tiles = new Map<number,HTMLButtonElement>();
const destinations=new Set<number>();
const action = el('action');
const prefs = {reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,contrast:false,muted:false,ambience:false};
const tutorialSeed = 'FIRST-30';
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase();
const read = (key:string) => {try{return localStorage.getItem('ouroboros_'+key)}catch{return null}};
const persist = (key:string,value:string) => {try{localStorage.setItem('ouroboros_'+key,value)}catch{return}};
type Preference=keyof typeof prefs;
const settings = Object.keys(prefs) as Preference[];
for (const key of settings) if(read(key)!==null) prefs[key]=read(key)==='yes';
let speed = [1,2,4].find(n=>String(n)===read('speed'))??1;
let guide = !read('guided');
const resumed=loadRun();
let sessionId=(resumed && read('session')) || randomSeed()+randomSeed();
let hasRun=resumed!==null;
let run = resumed ?? initial(guide ? tutorialSeed : randomSeed());
function quotaHint(){
  const target=quota(run);
  if(run.total<target)return fmt(target-run.total)+' points to clear this blind.';
  if(run.stage===8)return 'Quota met. Finish the circuit or chase a record.';
  if(run.total<2*target)return 'Quota met. Reach '+fmt(2*target)+' for +1 gold.';
  if(run.total<5*target)return '+1 gold secured. Reach '+fmt(5*target)+' for +2.';
  return 'Maximum bonus secured: +2 gold.';
}
let detail = run.phase==='shop'?(shopLinkSpent(run)?'Bronze link used. Buy dice or start the next blind.':'Pick a link, then two tiles.'):quotaHint();
type Receipt={session:string,stage:number,total:number,score:number,points:number,mult:number,chain:number};
function restoreReceipt():Receipt|undefined{
  try{
    const data:Receipt=JSON.parse(read('receipt')??'null');
    if(data?.session!==sessionId || data.stage!==run.stage || data.total!==run.total)return;
    if([data.score,data.points,data.mult,data.chain].every(n=>Number.isFinite(n)&&n>=0)&&data.score<=data.total)return data;
  }catch{return}
}
let receipt=restoreReceipt();
let tracing = false;
let held = false;
let hovered:number|undefined;
let nudge:-1|0|1 = 0;
let shop:Link['kind']|undefined;
let from:number|undefined;
let fastForward:undefined|(()=>void);
let focusTile=run.tile;
let board:BoardScene;
let point:typeof import('./scenes/BoardScene').point;
const menu=el('title-menu');
const app=el('app');
let usingKeyboard=false;
let pointerX=-1,pointerY=-1;
let moving:PointerEvent|undefined;
function trackPointer(e:PointerEvent){
  moving=e.pointerType!=='touch' && (e.clientX!==pointerX||e.clientY!==pointerY)?e:undefined;
  pointerX=e.clientX;pointerY=e.clientY;
}
document.addEventListener('keydown',()=>{usingKeyboard=true},true);
document.addEventListener('pointerdown',e=>{usingKeyboard=false;trackPointer(e)},true);
document.addEventListener('pointermove',trackPointer,true);
const motions=new Set<Animation>();
function animate(node:HTMLElement,frames:Keyframe[],duration:number,delay=0){
  if(prefs.reduced || typeof node.animate!=='function')return;
  const motion=node.animate(frames,{duration,delay,easing:'cubic-bezier(.21,.84,.33,1)'});
  motions.add(motion);
  motion.onfinish=motion.oncancel=()=>motions.delete(motion);
}
function stopMotion(){
  for(const motion of motions)motion.cancel();
  motions.clear();
  el('popup').classList.remove('pulse');
}
function bankMotion(value:number){
  if(prefs.reduced)return;
  const popup=el('popup');
  const total=el('total');
  const end=total.getBoundingClientRect();
  const tile=tiles.get(run.tile)!.getBoundingClientRect();
  const finishX=end.left+end.width/2,finishY=end.top+end.height/2;
  const startX=tile.left+tile.width/2,startY=tile.top+tile.height/2;
  const travel=startY>0&&startY<innerHeight&&finishY>0&&finishY<innerHeight;
  if(travel){
    const pos=point(run.tile);
    popup.style.left=pos.x/10+'%';
    popup.style.top=pos.y/10+'%';
    popup.textContent='+'+fmt(value);
    animate(popup,[
      {opacity:1,transform:'translate(0,0) scale(1)'},
      {opacity:.95,offset:.64},
      {opacity:0,transform:'translate('+(finishX-startX)+'px,'+(finishY-startY)+'px) scale(.6)'}
    ],215);
  }
  animate(total,[{transform:'scale(1)'},{transform:'scale(1.075)',offset:.35},{transform:'scale(1)'}],155,travel?100:0);
}
function renderReceipt(){
  const row=el('receipt');
  row.hidden=!receipt;
  if(!receipt)return;
  const {points,mult,score,chain}=receipt;
  row.innerHTML='<span>Last roll · '+fmt(points)+' × '+factor(mult)+(chain?' · '+plural(chain,'link'):'')+'</span><b>+'+fmt(score)+'</b>';
}
function showBoardAfterSelection(){
  const board=el('surface');
  const rect=board.getBoundingClientRect();
  if(rect.top<0 || rect.bottom>innerHeight){
    const header=el('meter').getBoundingClientRect();
    const y=header.top<rect.top&&rect.bottom-header.top<innerHeight-100?header.top-50:rect.top-8;
    window.scrollBy({top:y,behavior:'instant'});
  }
}
function focusAction(id:string){
  if(usingKeyboard) button(id)?.focus();
}
let firstCue=true;
function uiSound(cue:'select'|'back'|'transition'){
  synth.unlock();
  synth.play(firstCue&&cue==='select'?'title':cue);
  firstCue=false;
}
function boardName(){
  return run.boardId==='brd_vipers'?'Pit of Vipers':'Classic';
}
function difficulty(){
  return run.coilRank===2?(run.singleLink?' · Bronze 1L':' · Bronze'):'';
}
function finished(){
  return run.phase==='won'||run.phase==='lost';
}
function titleAction(){
  return button(hasRun?'menu-continue':'menu-start');
}
export function openTitle(){
  stopMotion();
  applySettings();
  app.hidden=true;
  menu.hidden=false;
  button('menu-start').hidden=hasRun;
  button('menu-continue').hidden=!hasRun;
  button('menu-new').querySelector('span')!.textContent=hasRun?'New run':'Custom run';
  if(hasRun){
    const stage=run.phase==='shop'?'Shop':blinds[run.stage%3];
    const status=finished()?(run.phase==='won'?'Circuit complete':'Circuit broken'):'Ante '+(Math.floor(run.stage/3)+1)+' · '+stage;
    text('resume-label',finished()?'View result':'Continue');
    text('resume-status',boardName()+difficulty()+' · '+status+(run.shuffle?' · Shifting Table':''));
  }
  window.scrollTo(0,0);
  if(usingKeyboard) titleAction().focus({preventScroll:true});
  animate(el('title-art'),[{opacity:.8,transform:'translateY(-6px) rotate(-2deg)'},{opacity:1,transform:'none'}],205);
}
async function enterBoard(create?:()=>void){
  uiSound('transition');
  menu.hidden=true;
  if(!board){
    const mounted=await duringLoad('Setting the board…',async()=>{
      const engine=await import('./ui/titleBoard');
      return engine.mountBoard();
    });
    if(!mounted)return;
    board=mounted.board;
    point=mounted.point;
  }
  app.hidden=false;
  window.scrollTo(0,0);
  if(create)create();
  else {
    if(!hasRun){persist('session',sessionId);save()}
    render();
    focusAction(finished()?'again':run.phase==='shop'?'next':run.pending===null?'roll':'keep');
  }
  el('game').dataset.ready='true';
}
function leaveBoard(){
  if(fastForward || app.hidden)return;
  uiSound('back');
  held=false;hovered=undefined;
  openTitle();
}
function menuKey(e:KeyboardEvent){
  const actions=Array.from(menu.querySelectorAll<HTMLElement>('button:not([hidden]), a'));
  const index=actions.indexOf(document.activeElement as HTMLElement);
  if(index===-1 && (e.key==='Enter'||e.key===' ')){
    e.preventDefault();titleAction().click();return;
  }
  const order:Record<string,number>={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1};
  const direction=order[e.key];
  if(!direction)return;
  e.preventDefault();
  const next=index===-1?(direction===1?0:actions.length-1):(index+direction+actions.length)%actions.length;
  actions[next].focus();
}
printMark(el('wordmark'));
connectGamepad(()=>{usingKeyboard=true});
button('menu-start').onclick=button('menu-continue').onclick=()=>void enterBoard();
button('menu-home').onclick=leaveBoard;
button('menu-new').onclick=()=>configure(false);
button('menu-daily').onclick=()=>configure(true);
button('menu-records').onclick=()=>{
  uiSound('select');
  html('content','<h2 id="dialog-title">Local records</h2>');
  profile(true);
  dialog.showModal();
};

function applySettings(){
  document.body.classList.toggle('contrast',prefs.contrast);
  document.body.classList.toggle('reduced',prefs.reduced);
  synth.setMuted(prefs.muted);
  synth.setAmbience(prefs.ambience);
  button('speed').setAttribute('aria-label','Animation speed: '+speed+'×');
  text('speed',speed+'×');
}
function save(){
  hasRun=true;
  el('storage-alert').hidden=saveRun(run);
}
function endGuide(){
  guide=false;
  persist('guided','yes');
  el('tip').hidden=true;
}
function message(value:string){
  const hint=el('hint');
  if(hint && hint.textContent!==value)hint.textContent=value;
}
function disabledSnake(link:Link){
  return link.kind==='snake' && link.from%2===0 && run.stage%3===2 && run.phase!=='shop' && activeBoss(run).id==='boss_parity_lock';
}
function visibleLinks(){
  return run.links.filter(link=>!disabledSnake(link));
}
function draw(){
  if(fastForward || !board || app.hidden) return;
  const goal = run.phase==='shop'?100:goalTile(run);
  const focus=new Set<string>();
  const odds=new Map<number,number>();
  const paths=run.phase==='board' && run.pending===null && (tracing||held)?previewOdds(run):[];
  if(paths.length){
    for(const row of paths)odds.set(row.landing,(odds.get(row.landing)??0)+row.probability);
  }
  const landings:number[]=[];
  let ghost:Link|undefined;
  let isolate=false;
  const mark=(events:Event[])=>{for(const e of events) if(e.linkId) focus.add(e.linkId)};
  let note=guide && run.stage===0 && run.rolls===6 && run.phase==='board' && run.pending===null ? 'Tile 3 starts a chain of three links.' : detail;
  if(shop && from!==undefined && hovered!==undefined && hovered!==from){
    const purchase=buy(run,shop,from,hovered);
    if(purchase.next){
      ghost=purchase.next.links.at(-1);
      const preview=previewPlacement(run,shop,from,hovered);
      if(preview){
        const impact=preview.score?'+'+fmt(preview.score)+' before steps':'×'+factor(preview.mult)+' mult';
        note=preview.links===0?(goalTile(advance(run))===75?'Inactive next blind · Goal is 75':'Inactive next blind · Even snake head'):from+' → '+hovered+' · '+(preview.loops?'Loop · ':'')+plural(preview.links,'link')+' · '+impact;
      }
    } else note=purchase.error;
  } else if(run.phase==='board' && hovered!==undefined && hovered<=goal){
    const prediction=resolveMove(run,hovered,0);
    mark(prediction.events);
    landings.push(hovered);
    isolate=true;
    const blocked=run.links.some(link=>link.from===hovered&&disabledSnake(link));
    note='Tile '+hovered+(blocked?' · Snake disabled by the Odd Tax':prediction.chain ? ' → '+prediction.events.filter(e=>e.linkId).map(e=>e.tile).join(' → ')+' · +'+prediction.points+' pts × '+factor(prediction.mult) : hovered===goal?' · Ends the round':prediction.mire?' · Mire: lose a nudge':' · No outgoing link');
  } else if (run.phase==='board' && run.pending!==null) {
    const result=commit(run,nudge)?.result;
    if(result) {
      mark(result.events);isolate=true;
      const walk=result.events.filter(e=>e.kind==='walk');
      landings.push(walk.at(-1)?.tile??run.tile);
      note='Tile '+landings[0]+(result.chain?' → '+result.tile+' · '+plural(result.chain,'link'):'')+' · +'+fmt(result.score)+(result.mire?' · Mire: −1 nudge':'');
    }
  } else if(run.phase==='board' && (tracing || held)){
    isolate=true;
    for(const row of paths)mark(row.result.events);
    landings.push(...odds.keys());
    note='Gold tiles show where the die can land.';
  }
  for(const [tile,btn] of tiles){
    btn.classList.toggle('goal',tile===goal);
    const outgoing=run.links.find(l=>l.from===tile);
    const inactive=outgoing&&disabledSnake(outgoing);
    btn.classList.toggle('entry',!!outgoing&&!inactive);
    const legal=!!shop && from!==undefined && destinations.has(tile);
    const chance=odds.get(tile);
    const oddsLabel=chance?Number((chance*100).toFixed(1))+'%':'';
    const label='Tile '+tile+(tile===run.tile?', your token':'')+(tile===goal?', goal':'')+(inactive?', snake disabled by the Odd Tax':outgoing?', '+outgoing.kind+' to '+outgoing.to:'')+(legal?', valid destination':'')+(chance?', '+oddsLabel+' chance':'');
    if(btn.getAttribute('aria-label')!==label)btn.setAttribute('aria-label',label);
    btn.classList.toggle('pick',from===tile);
    btn.classList.toggle('inspect',hovered===tile);
    btn.classList.toggle('muted',tile>goal);
    btn.classList.toggle('destination',legal);
    if(chance){btn.dataset.odds=oddsLabel;btn.dataset.oddsShort=Math.round(chance*100)+'%'}
    else {delete btn.dataset.odds;delete btn.dataset.oddsShort}
  }
  board.display({tile:run.tile,goal,links:visibleLinks(),contrast:prefs.contrast,focus:isolate?focus:undefined,landings,ghost});
  message(note);
  if(usingKeyboard&&shop&&from!==undefined)tell(note);
}
function face(value:number) {
  const pips=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][value-1];
  return '<div class="die" aria-hidden="true">'+pips.map(n=>'<i style="grid-area:'+Math.ceil(n/3)+'/'+((n-1)%3+1)+'"></i>').join('')+'</div>';
}
function dieCard(value:number|null){
  return '<div class="dice">'+(value?face(value):artwork(activeDie(run).id))+'<div><span class="cap">'+(value?'You rolled':'Dice bag')+'</span><h2>'+(value?'Face '+value:activeDie(run).name)+'</h2></div></div>';
}
function diceRow(mode:'buy'|'equip'){
  const bag=dieBag(run);
  const entries=dice.filter(d=>bag.includes(d.id)===(mode==='equip'));
  if(!entries.length || (mode==='equip' && entries.length===1))return;
  const row=document.createElement('div');
  row.className='dice-row';
  for(const d of entries){
    const btn=document.createElement('button');
    const faces=d.id==='die_standard'?'1–6':[...new Set(d.faces)].join(' · ');
    btn.innerHTML=artwork(d.id)+'<span>'+d.name.replace('Loaded ','').replace(' Die','')+'</span><small>'+faces+'</small>';
    if(mode==='buy'){
      btn.dataset.purchase=d.id;
      btn.querySelector('span')!.textContent=d.name+' · '+d.cost+'g';
      btn.disabled=run.gold<d.cost;
      btn.onclick=()=>{
        const purchase=buyDie(run,d.id);
        if(!purchase.next){message(purchase.error);return}
        synth.unlock();synth.play('purchase');
        run=purchase.next;shop=undefined;from=undefined;hovered=undefined;
        detail=d.name+' added. Select it before rolling next blind.';
        save();render();focusAction('next');tell(detail);
      };
    }else{
      btn.dataset.die=d.id;
      btn.setAttribute('aria-pressed',String(activeDie(run).id===d.id));
      btn.onclick=()=>{
        if(d.id!==activeDie(run).id)uiSound('select');
        run=equipDie(run,d.id);held=false;hovered=undefined;
        detail=d.name+' equipped. Trace shows possible landings.';
        save();render();focusAction('roll');tell(detail);
        if(!usingKeyboard&&el('total').getBoundingClientRect().top<0)window.scrollTo(0,0);
      };
    }
    row.append(btn);
  }
  action.insertBefore(row,el('hint'));
}
const requirements:Record<ReturnType<typeof readMeta>['achievements'][number],string>={
  'First circuit':'Trigger 3 links in a roll.',
  'Overdrive':'Trigger 10 links in a roll.',
  'Five figures':'Bank 10,000 points in a roll.',
  'Full charge':'Trigger 12 links in a roll.',
  'Crown of coils':'Win a run on either board.',
  'Venom master':'Win on Pit of Vipers.',
  'Double crown':'Win on both boards.',
  'Snake charmer':'Win without buying a snake.',
  'Bronze crown':'Win on Bronze Coil.',
  'Circuit architect':'Win Bronze with one link per shop.'
};
function profile(expanded=false){
  const p=readMeta();
  const stats=document.createElement('p');
  stats.id='records';
  stats.textContent='Local records · '+plural(p.wins,'win')+' in '+plural(p.totalRunsCompleted,'finished run')+'. Best roll: '+fmt(p.bestScore)+' · Longest chain: '+p.bestChain+'.';
  const awards=document.createElement('p');
  awards.id='awards';
  awards.textContent=p.achievements.length?'Achievements · '+p.achievements.join(' · '):'Chain three links in one roll for your first achievement.';
  el('content').append(stats,awards);
  if(!expanded)return;
  const entries=Object.entries(requirements);
  stats.textContent=plural(p.wins,'win')+' / '+plural(p.totalRunsCompleted,'run')+' · Best roll '+fmt(p.bestScore)+' · Longest chain '+p.bestChain;
  awards.textContent='Achievements · '+p.achievements.length+' / '+entries.length;
  const list=document.createElement('ul');
  list.className='trophies';
  for(const [name,requirement] of entries){
    const item=document.createElement('li');
    const earned=p.achievements.some(title=>title===name);
    const asset=name.toLowerCase().replaceAll(' ','-');
    item.classList.toggle('earned',earned);
    item.innerHTML='<span class="medal">'+artwork('feat-'+asset)+(earned?'':artwork('feat-locked'))+'</span><span><b>'+name+'</b><span class="sr">'+(earned?' earned':' locked')+'</span><small>'+requirement+'</small></span>';
    list.append(item);
  }
  el('content').append(list);
}
const bossRules:Record<string,string>={
  boss_short_board:'Tile 75 ends the blind.',
  boss_heavy_dice:'Rolls lose 1, down to a minimum of 1.',
  boss_chain_dampener:'Only six links per roll. No Overdrive.',
  boss_short_fuse:'Four rolls. Quota reduced by 15%.',
  boss_quicksand:'Empty tile: half this roll’s score and lose one nudge if available.',
  boss_parity_lock:'Snakes starting on even tiles are disabled.'
};
function render(){
  stopMotion();
  const previous=action.dataset.phase;
  applySettings();
  renderReceipt();
  const ante=Math.floor(run.stage/3)+1;
  text('ante','Ante '+ante+' / 3'+difficulty());
  text('blind',blinds[run.stage%3]);
  text('layout-name',boardName());
  text('gold',fmt(run.gold));
  text('total',fmt(run.total));
  text('target',fmt(quota(run)));
  text('rolls',run.rolls);
  text('nudges',run.nudges);
  html('roll-label',(run.rolls===1?'roll':'rolls')+'<span class="remaining"> left</span>');
  text('nudge-label',run.nudges===1?'nudge':'nudges');
  text('position',run.tile);
  text('seed','Seed · '+run.seed);
  const meter=el('meter');
  const pct=Math.min(100,run.total/quota(run)*100);
  meter.setAttribute('aria-valuemax',String(quota(run)));
  meter.setAttribute('aria-valuenow',String(Math.min(run.total,quota(run))));
  meter.querySelector('i')!.style.width=pct+'%';
  text('score-title',pct>=100?'Quota met':'Round total');
  document.querySelector('.bank')!.classList.toggle('cleared',pct>=100);
  document.querySelector('.score')!.classList.toggle('long',run.total>=10000);
  document.querySelector('.score')!.classList.toggle('dense',run.total>=1000);
  el('boss').classList.toggle('active',run.phase==='board'&&run.stage%3===2);
  const boss=activeBoss(run.phase==='shop'?advance(run):run);
  const bossLabel=run.phase==='board'&&run.stage%3===2?'Active boss':finished()?'Last boss':'Upcoming boss';
  text('boss-kind',bossLabel+(run.shuffle?' · Shifting Table':''));
  text('boss-name',boss.name);
  const finale=run.shuffle&&run.stage<6?activeBoss({...run,stage:8}):undefined;
  text('boss-rule',bossRules[boss.id]??boss.rule);
  const forecast=el<HTMLDetailsElement>('forecast');
  if(finale&&finale.id!==boss.id){
    if(forecast.hidden||forecast.dataset.boss!==finale.id)forecast.open=true;
    forecast.dataset.boss=finale.id;
    forecast.hidden=false;
    text('forecast-name','Final boss: '+finale.name);
    text('forecast-rule',bossRules[finale.id]??finale.rule);
  }else forecast.hidden=true;
  document.querySelector<HTMLImageElement>('.seal')!.src=icon(boss.id);
  button('restart').disabled=button('menu-home').disabled=!!fastForward;
  button('trace').disabled=!!fastForward || run.phase!=='board';
  button('trace').setAttribute('aria-pressed',String(tracing));
  let tip='';
  if(guide && run.stage===0 && !fastForward) {
    if(run.phase==='shop' && run.gold>=4 && !run.links.some(link=>link.from===28)) tip='Link a ladder’s top to another ladder’s foot.';
    else if(run.rolls===6) tip=run.pending===null?'Reach 220. Ladders add points, snakes multiply them.':'Keep the 2 to ride the snake into a second ladder.';
    else if(run.rolls===5 && run.tile===28) tip=run.pending===null?'Spend a nudge to steer the next roll by one space.':'Choose +1 to reach the ladder at 31. Nudges refresh each round.';
  }
  el('tip').hidden=!tip;
  if(tip){
    html('tip',tip+'<button id="skip-guide">Skip tutorial</button>');
    button('skip-guide').onclick=endGuide;
  }
  if(fastForward){
    action.dataset.command='moving';
    action.innerHTML='<div><span class="cap">Resolving</span><h2 id="move">Walking…</h2></div><button id="skip">Skip ⇥</button><p id="readout"></p>';
    button('skip').onclick=()=>fastForward?.();
    return;
  }
  action.dataset.phase=run.phase;
  action.dataset.command=run.phase==='board'?(run.pending===null?'roll':'choose'):run.phase;
  if(run.phase==='board'){
    if(run.pending===null) {
      action.innerHTML=dieCard(null)+'<button class="primary" id="roll">Roll die</button><p id="hint"></p>';
      diceRow('equip');
      if(canCashOut(run)){
        const bank=document.createElement('button');
        bank.id='cash-out';
        bank.textContent=run.stage===8?'Claim win':'Bank & shop';
        bank.onclick=claimReward;
        const prompt=document.createElement('small');
        prompt.id='bank-note';
        prompt.textContent=run.stage===8?'You’ve won. Keep rolling for records or finish now.':'Gold reward maxed. Keep rolling for records or skip the remaining rolls.';
        action.append(bank,prompt);
      }
      button('roll').onclick=()=>dispatchRoll();
      const die=action.querySelector<HTMLElement>('.dice')!;
      die.onpointermove=e=>{if(e===moving&&!held){held=true;draw()}};
      die.onpointerleave=()=>{if(held){held=false;draw()}};
    } else {
      const options=([-1,0,1] as const).map(v=>{
        const candidate=commit(run,v)?.result;
        return '<button id="'+(v===0?'keep':v===1?'plus':'minus')+'" data-nudge="'+v+'" '+(candidate?'data-score="'+candidate.score+'"':'disabled')+' class="'+(v===0?'primary':'')+'">'+(v===0?'Keep':v===1?'+1':'−1')+'<small>'+(candidate?'+'+fmt(candidate.score):'—')+'</small></button>';
      });
      action.innerHTML=dieCard(run.pending)+'<div class="actions">'+options.join('')+'</div><p id="hint"></p>';
      action.querySelectorAll<HTMLButtonElement>('[data-nudge]').forEach(btn=>{
        const value=Number(btn.dataset.nudge) as -1|0|1;
        const preview=()=>{if(!btn.disabled){nudge=value;draw()}};
        btn.onfocus=preview;
        btn.onpointermove=e=>{if(e===moving&&nudge!==value)preview()};
        btn.onpointerleave=()=>{nudge=0;draw()};
        btn.onclick=()=>play(value);
      });
    }
  } else if(run.phase==='shop'){
    action.innerHTML='<div class="action-title"><h2>Circuit shop</h2><span class="cap">Cleared ✓</span></div><div class="buys"><button id="ladder"><span>'+artwork('lad_wooden')+'Cedar Rung</span>4 gold</button><button id="snake"><span>'+artwork('snk_garden')+'Garden Adder</span>4 gold</button></div><p id="hint"></p><p id="economy">Earn 1 gold per 5 held (max 5). Beat 2× quota for +1 or 5× for +2.</p><button id="next" class="primary">Next blind →</button>';
    diceRow('buy');
    for(const kind of ['ladder','snake'] as const) {
      const btn=button(kind);
      btn.disabled=run.gold<4||shopLinkSpent(run);
      btn.setAttribute('aria-pressed',String(kind===shop));
      btn.onclick=()=>{
        uiSound('select');
        shop=shop===kind?undefined:kind;from=undefined;
        detail=shop?'Select a free start tile, then a tile 8–30 spaces '+(shop==='ladder'?'higher.':'lower.'):'Select a piece to place it on the board.';
        render();
        if(shop && usingKeyboard)tiles.get(focusTile)?.focus();
        else if(shop)showBoardAfterSelection();
        if(!shop)focusAction(kind);
      };
    }
    button('next').onclick=()=>{
      uiSound('transition');
      endGuide();shop=undefined;from=undefined;
      run=advance(run);receipt=undefined;
      detail='New blind. Your links carry over.';
      save();render();focusAction('roll');tell(detail);
      if(!usingKeyboard)window.scrollTo(0,0);
    };
  } else {
    const outcome=run.phase==='won'?'Circuit complete':'Circuit broken';
    const recap=fmt(run.total)+' / '+fmt(quota(run))+' points';
    action.innerHTML='<div class="run-result"><img src="'+icon('run-'+run.phase)+'" alt="" width="96" height="64"><div><h2>'+outcome+'</h2><p>'+recap+'</p></div></div>'+
      '<p>Ante '+ante+' · Best chain: '+plural(run.maxChain,'link')+' · '+plural(run.draws,'roll')+(run.shuffle?' · Shifting Table':'')+'</p>'+
      '<button class="primary" id="again">Replay this seed</button><button id="fresh">New run</button>';
    const records=document.createElement('p');
    const p=readMeta();
    records.textContent='Career · '+plural(p.wins,'win')+' · Best roll '+fmt(p.bestScore)+' · '+plural(p.achievements.length,'achievement');
    action.append(records);
    button('again').onclick=()=>start(run.seed,run.boardId,run.coilRank,run.singleLink,run.shuffle);
    button('fresh').onclick=()=>start(randomSeed(),run.boardId,run.coilRank,run.singleLink,run.shuffle);
  }
  draw();
  const die=action.querySelector<HTMLElement>('.die');
  if(die)animate(die,[{transform:'rotate(-12deg) scale(.88)'},{transform:'rotate(0deg) scale(1)'}],165);
  else if(previous&&previous!==run.phase)animate(action,[{opacity:.65},{opacity:1}],140);
}
function start(seed:string,boardId:BoardId='brd_classic',coilRank:CoilRank=1,singleLink=false,shuffle=false){
  endGuide();receipt=undefined;fastForward=undefined;shop=undefined;from=undefined;nudge=0;hovered=undefined;held=false;
  sessionId=randomSeed()+randomSeed();
  persist('session',sessionId);
  run=initial(seed,boardId,coilRank,singleLink,shuffle);detail=boardId==='brd_vipers'?'Pit of Vipers · Aim for the ladder at 4, then 16.':'Reach the quota before your rolls run out.';
  save();render();focusAction('roll');tell('New run. Small Blind.');
  if(!usingKeyboard)window.scrollTo(0,0);
}
function shopNote(gold:number){
  const tip=guide&&run.stage===0?'Try an Adder from 28 to 6.':
    run.boardId==='brd_vipers'&&run.stage===0?'Try a ladder from 10 to 32.':
    run.singleLink?'Buy one link per shop. Dice don’t count.':'Pick a link, then two tiles.';
  return '+'+gold+' gold · '+tip;
}
function claimReward(){
  if(fastForward||!canCashOut(run))return;
  const oldGold=run.gold;
  run=cashOut(run);
  recordProgress(sessionId,run);
  detail=run.phase==='shop'?shopNote(run.gold-oldGold):'Circuit complete.';
  synth.unlock();synth.play('clear');
  held=false;hovered=undefined;
  save();render();tell(detail);
  focusAction(run.phase==='shop'?'next':'again');
}
function dispatchRoll(){
  if(app.hidden || fastForward || run.pending!==null || run.phase!=='board')return;
  synth.unlock();synth.play('roll');run=roll(run);held=false;hovered=undefined;nudge=0;
  save();render();focusAction('keep');tell('Rolled '+run.pending+'. Keep or nudge.');
}
function floating(tile:number,value:string){
  if(prefs.reduced)return;
  const p=point(tile);
  const popup=el('popup');
  popup.classList.remove('pulse');
  popup.style.left=Math.min(80,Math.max(20,p.x/10))+'%';
  popup.style.top=Math.max(10,p.y/10-7)+'%';
  popup.textContent=value;
  void popup.offsetWidth;
  popup.classList.add('pulse');
}
function play(change:-1|0|1){
  if(fastForward)return;
  const pair=commit(run,change);
  if(!pair)return;
  synth.unlock();
  const {next,result}=pair;
  const charges=new Map<string,number>();
  const oldGold=run.gold;
  let frame=0,index=0,tile=run.tile,progress=0,previous=performance.now(),links=0;
  const finish=(skip=false)=>{
    cancelAnimationFrame(frame);
    fastForward=undefined;
    run=next;recordProgress(sessionId,run,result.score);nudge=0;hovered=undefined;
    receipt={session:sessionId,stage:run.stage,total:run.total,points:result.points,mult:result.mult,score:result.score,chain:result.chain};
    persist('receipt',JSON.stringify(receipt));
    detail=run.phase==='shop'?shopNote(run.gold-oldGold):quotaHint();
    synth.play(run.phase==='lost'?'loss':run.phase==='board'?'bank':'clear');
    save();render();tell('Banked '+result.score+' · Round total '+run.total+' · '+detail);
    focusAction(run.phase==='board'?'roll':run.phase==='shop'?'next':'again');
    if(!skip)bankMotion(result.score);
  };
  if(prefs.reduced){finish(true);return}
  const skip=()=>finish(true);
  fastForward=skip;
  render();
  focusAction('skip');
  const tick=(time:number)=>{
    if(fastForward!==skip)return;
    const e=result.events[index];
    if(!e){finish();return}
    if(progress===0){
      const cue=e.kind==='ladder'||e.kind==='snake'||e.kind==='overdrive'?e.kind:'walk';
      if(e.linkId) {
        charges.set(e.linkId,(charges.get(e.linkId)??2)-1);links++;
        board.display({tile,goal:goalTile(run),links:visibleLinks(),contrast:prefs.contrast,charges,focus:new Set([e.linkId])});
      }
      synth.play(cue,Math.max(0,links-1));
      const label=e.kind==='overdrive'?'OVERDRIVE!':e.kind==='ladder'?'Climb':e.kind==='snake'?'Slide':e.kind==='goal'?'Summit':'Walk';
      text('move',label);
      text('readout','Tile '+e.tile+' · '+plural(links,'link'));
      if(e.value && e.kind!=='walk')floating(e.tile,(e.kind==='snake'||e.kind==='overdrive'?'×':'+')+e.value);
    }
    const duration=e.kind==='walk'?105:e.kind==='overdrive'?600:380;
    progress=Math.min(1,progress+Math.max(1,time-previous)*speed/duration);
    previous=time;
    board.travel(tile,e.tile,e.kind==='snake',progress*(2-progress));
    if(progress>=1){tile=e.tile;index++;progress=0;text('position',tile)}
    frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
}
function select(tile:number){
  if(fastForward)return;
  if(!shop){hovered=tile;draw();return}
  if(from===undefined) {
    if(tile===1 || tile===100 || run.links.some(l=>l.from===tile)){
      detail='Choose a free start tile from 2 to 99.';message(detail);tell(detail);return;
    }
    from=tile;
    destinations.clear();
    for(const target of tiles.keys())if(buy(run,shop,from,target).next)destinations.add(target);
    detail='From '+tile+' · Pick a tile 8–30 spaces '+(shop==='ladder'?'higher.':'lower.');
    draw();tell(detail);return;
  }
  if(from===tile){from=undefined;detail='Choose a different start tile.';draw();tell(detail);return}
  const purchase=buy(run,shop,from,tile);
  if(!purchase.next){message(purchase.error);tell(purchase.error);return}
  synth.unlock();synth.play('purchase');
  detail='Placed '+from+' → '+tile+'. Links persist between rounds.';
  run=purchase.next;shop=undefined;from=undefined;hovered=undefined;
  if(shopLinkSpent(run))detail='Bronze link used. Buy dice or start the next blind.';
  save();render();tell(detail);focusAction('next');
}
for(let tile=1;tile<=100;tile++){
  const pos=coordinates(tile,10);
  const btn=document.createElement('button');
  btn.style.gridArea=(pos.row+1)+'/'+(pos.col+1);
  const number=document.createElement('span');
  number.className='tile-number';number.textContent=String(tile);number.setAttribute('aria-hidden','true');
  btn.append(number);btn.dataset.tile=String(tile);
  btn.setAttribute('aria-label','Tile '+tile);
  btn.tabIndex=tile===focusTile?0:-1;
  btn.onfocus=()=>{
    tiles.get(focusTile)!.tabIndex=-1;
    focusTile=tile;btn.tabIndex=0;hovered=tile;draw();
  };
  btn.onblur=btn.onpointerleave=()=>{hovered=undefined;draw()};
  btn.onpointermove=e=>{if(e===moving&&hovered!==tile){hovered=tile;draw()}};
  btn.onclick=()=>select(tile);
  btn.onkeydown=e=>{
    const shift:Record<string,number[]>={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
    const delta=shift[e.key];
    if(!delta)return;
    e.preventDefault();
    const target=[...tiles.keys()].find(n=>{
      const p=coordinates(n,10);
      return p.row===pos.row+delta[0] && p.col===pos.col+delta[1];
    });
    if(target)tiles.get(target)!.focus();
  };
  tiles.set(tile,btn);el('tiles').append(btn);
}
button('trace').onclick=()=>{tracing=!tracing;hovered=undefined;button('trace').setAttribute('aria-pressed',String(tracing));draw()};
button('speed').onclick=()=>{speed=speed===4?1:speed*2;persist('speed',String(speed));applySettings()};
button('menu-help').onclick=button('help').onclick=()=>{
  uiSound('select');
  html('content','<h2 id="dialog-title">The great circuit</h2><img class="art" alt="" src="'+import.meta.env.BASE_URL+'assets/edition/lab-route.svg"><p><b>Beat the quota, not the board.</b> Each step earns 3 points. Ladders add points. Snakes multiply them. Both can trigger twice per roll.</p><p>Keep the die or spend a nudge to adjust it by one. Each roll banks its own points × multiplier. Ten links double the multiplier. Reaching the crown ends the blind early with 50 bonus points.</p><p>After a clear, buy links by picking a start and an end tile. Wire exits to other entries. Buy loaded dice to narrow the possible faces, then switch freely before rolling. Beat three blinds in each of three antes.</p><p><kbd>Space</kbd> roll, keep or skip · <kbd>← →</kbd> pick nudges · <kbd>Enter</kbd> select · <kbd>Esc</kbd> cancel placement. Turn on Trace to highlight reachable chains.</p><p>Controller: D-pad or left stick to move, A to select, B to go back. Use left or right to change a board or difficulty.</p><p><a href="./lab.html">Practice a single decision in Circuit Lab</a>.</p>');
  dialog.showModal();
};
button('menu-options').onclick=button('options').onclick=()=>{
  uiSound('select');
  const labels={ambience:'Table music',muted:'Mute sound',contrast:'High contrast',reduced:'Reduced motion'};
  html('content','<h2 id="dialog-title">Settings</h2>'+settings.map(key=>'<label class="options">'+labels[key]+'<input id="'+key+'" type="checkbox" '+(prefs[key]?'checked':'')+'></label>').join(''));
  profile();
  for(const key of settings){
    const input=el<HTMLInputElement>(key);
    input.onchange=()=>{
      prefs[key]=input.checked;persist(key,input.checked?'yes':'no');applySettings();
      if(key==='muted'||key==='ambience')synth.unlock();
      if(prefs.reduced){stopMotion();fastForward?.()}
      draw();
    };
  }
  dialog.showModal();
};
button('seed').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(run.seed);
    text('seed','Seed copied ✓');
    setTimeout(()=>text('seed','Seed · '+run.seed),1400);
  }catch{
    html('content','<h2 id="dialog-title">Copy seed</h2><input readonly id="seed-input">');
    el<HTMLInputElement>('seed-input').value=run.seed;
    dialog.showModal();
    el<HTMLInputElement>('seed-input').select();
  }
};
button('restart').onclick=()=>configure(false);
function configure(daily:boolean){
  uiSound('select');
  const bronze=unlockedCoil(readMeta())===2;
  const warning=hasRun&&!finished()?'Starting replaces your current run. ':'';
  html('content','<h2 id="dialog-title">'+(daily?'Daily practice':'New run')+'</h2>'+
    '<p>'+warning+(daily?'Same seed for everyone. Changes at midnight UTC.':'Reuse a seed to replay.')+'</p>'+
    '<form id="new-game"><label for="layout">Starting board</label>'+
    '<div class="board-selection"><img id="layout-icon" alt="" width="40" height="40"><select id="layout"><option value="brd_classic">Classic 10×10</option><option value="brd_vipers">Pit of Vipers</option></select></div>'+
    '<label for="coil">Difficulty</label><select id="coil"><option value="1">Copper Coil · Standard</option><option value="2" '+(bronze?'':'disabled')+'>Bronze Coil · Boss quotas +20%</option>'+
    (bronze?'<option value="single">Bronze · One link per shop</option>':'')+'</select>'+
    (bronze?'<small id="single-note" hidden>Boss quotas +20%. One ladder or snake per shop. Dice don’t count.</small>':'<small class="lock-note">Win a run to unlock Bronze Coil.</small>')+
    (daily?'':'<label class="shuffle-choice"><input id="shuffle" type="checkbox"> Shifting Table · Seeded boss variants</label>')+
    (daily?'<label>Daily seed · UTC<input id="seed-input" readonly></label>':
      '<div class="seed-choice"><label for="seed-input">Seed (optional)</label><button type="button" id="daily" title="Use the daily practice seed">Daily · UTC</button></div><input id="seed-input" maxlength="32" placeholder="Random seed" autocomplete="off">')+
    '<button class="primary">Start run</button></form>');
  const layout=el<HTMLSelectElement>('layout');
  const coil=el<HTMLSelectElement>('coil');
  const input=el<HTMLInputElement>('seed-input');
  layout.value=run.boardId??'brd_classic';
  const showBoard=()=>{el<HTMLImageElement>('layout-icon').src=icon(layout.value==='brd_vipers'?'board-vipers':'board-classic')};
  layout.onchange=showBoard;
  showBoard();
  if(!daily)el<HTMLInputElement>('shuffle').checked=!!run.shuffle;
  coil.value=bronze&&run.coilRank===2?(run.singleLink?'single':'2'):'1';
  if(bronze){
    const explain=()=>{el('single-note').hidden=coil.value!=='single'};
    coil.onchange=explain;
    explain();
  }
  const setDate=()=>{
    const stamp=new Date().toISOString().slice(0,10);
    input.value=stamp;
    if(!daily)input.focus();
  };
  if(daily)setDate();
  else button('daily').onclick=setDate;
  el('new-game').onsubmit=e=>{
    e.preventDefault();
    const next=input.value.trim()||randomSeed();
    const boardId=layout.value as BoardId;
    const rank=unlockedCoil(readMeta())===2 && ['2','single'].includes(coil.value)?2:1;
    const single=rank===2 && coil.value==='single';
    const shuffle=!daily&&el<HTMLInputElement>('shuffle').checked;
    dialog.close();
    if(app.hidden)void enterBoard(()=>start(next,boardId,rank,single,shuffle));
    else start(next,boardId,rank,single,shuffle);
  };
  dialog.showModal();
}
document.addEventListener('keydown',e=>{
  if(dialog.open || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey)return;
  if(!menu.hidden){menuKey(e);return}
  if(app.hidden)return;
  if(e.key==='Escape' && shop){
    shop=undefined;from=undefined;detail='Placement cancelled. Select a board piece.';render();tell(detail);focusAction('next');return;
  }
  if(e.key==='Escape'){leaveBoard();return}
  if(run.phase!=='board')return;
  if(e.key===' '){
    if(e.target instanceof HTMLButtonElement && !['roll','keep','plus','minus','skip'].includes(e.target.id))return;
    e.preventDefault();
    if(fastForward)fastForward();
    else if(run.pending===null)dispatchRoll();
    else play(nudge);
  } else if(run.pending!==null && !fastForward && ['ArrowLeft','ArrowRight','a','d'].includes(e.key)){
    e.preventDefault();
    const delta=e.key==='ArrowLeft'||e.key==='a'?-1:1;
    const id=['minus','keep','plus'][Math.max(0,Math.min(2,nudge+1+delta))];
    if(!button(id).disabled)button(id).focus();
  }
});
