import Phaser from 'phaser';
import { readMeta, recordProgress } from './core/metaProfile';
import { activeDie, buyDie, dice, dieBag, equipDie, activeBoss, advance, blinds, buy, commit, goalTile, initial, previewOdds, quota, roll, type BoardId, type Run } from './core/runState';
import { clearRun, loadRun, saveRun } from './core/saveManager';
import { coordinates, type Link } from './core/board';
import { resolveRoll, type Event } from './core/chainResolver';
import { BoardScene, point } from './scenes/BoardScene';
import { synth } from './audio/sfxSynth';
import './style.css';

const el = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T;
const button = (id:string) => el<HTMLButtonElement>(id);
const fmt = (n:number) => n.toLocaleString('en-US');
const tell = (message:string) => {el('announce').textContent = message};
const text = (id:string,value:string|number) => {el(id).textContent=String(value)};
const html = (id:string,value:string) => {el(id).innerHTML=value};
const icon = (name:string) => import.meta.env.BASE_URL+'assets/icons/'+name+'.svg';
const dialog = el<HTMLDialogElement>('dialog');
const tiles = new Map<number,HTMLButtonElement>();
const action = el('action');
const prefs = {reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,contrast:false,muted:false};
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
persist('session',sessionId);
let run = resumed ?? initial(guide ? tutorialSeed : randomSeed());
let detail = 'Reach the quota before your rolls run out.';
let tracing = false;
let held = false;
let hovered:number|undefined;
let nudge:-1|0|1 = 0;
let shop:Link['kind']|undefined;
let from:number|undefined;
let fastForward:undefined|(()=>void);
let focusTile=run.tile;
let loading = true;
let usingKeyboard=false;
document.addEventListener('keydown',()=>{usingKeyboard=true},true);
document.addEventListener('pointerdown',()=>{usingKeyboard=false},true);
function focusAction(id:string){
  if(usingKeyboard) button(id)?.focus({preventScroll:true});
}
const board = new BoardScene(()=>{
  loading=false;
  el('game').dataset.ready='true';
  render();
});

function applySettings(){
  document.body.classList.toggle('contrast',prefs.contrast);
  document.body.classList.toggle('reduced',prefs.reduced);
  synth.setMuted(prefs.muted);
  text('speed',speed+'×');
}
function save(){
  el('storage-alert').hidden=saveRun(run);
}
function endGuide(){
  guide=false;
  persist('guided','yes');
  el('tip').hidden=true;
}
function message(value:string){
  const hint=el('hint');
  if(hint)hint.textContent=value;
}
function draw(){
  if(fastForward) return;
  const goal = run.phase==='shop'?100:goalTile(run);
  const focus=new Set<string>();
  const odds=new Map<number,number>();
  const landings:number[]=[];
  let ghost:Link|undefined;
  let isolate=false;
  const mark=(events:Event[])=>{for(const e of events) if(e.linkId) focus.add(e.linkId)};
  let note=guide && run.stage===0 && run.rolls===6 && run.phase==='board' && run.pending===null ? 'Roll the die. Tile 3 starts a chain.' : detail;
  if(shop && from!==undefined && hovered!==undefined && hovered!==from){
    const purchase=buy(run,shop,from,hovered);
    if(purchase.next){
      ghost=purchase.next.links.at(-1);
      const span=Math.abs(from-hovered);
      note=from+' → '+hovered+' · '+span+' spaces · '+(shop==='ladder'? '+'+span*5+' points':'×1.5 mult');
    } else note=purchase.error;
  } else if(run.phase==='board' && hovered!==undefined && hovered<=goal){
    const prediction=resolveRoll({tile:hovered,steps:[0],links:run.links,goal,boss:run.stage%3===2 && activeBoss(run).id==='boss_chain_dampener'?'dampener':undefined});
    mark(prediction.events);
    landings.push(hovered);
    isolate=true;
    note='Tile '+hovered+(prediction.chain ? ' → '+prediction.events.filter(e=>e.linkId).map(e=>e.tile).join(' → ')+' · +'+prediction.points+' pts × '+Number(prediction.mult.toFixed(2)) : hovered===goal?' · Ends the round':' · No outgoing link');
  } else if (run.phase==='board' && run.pending!==null) {
    const result=commit(run,nudge)?.result;
    if(result) {
      mark(result.events);isolate=true;
      const walk=result.events.filter(e=>e.kind==='walk');
      landings.push(walk.at(-1)?.tile??run.tile);
      note='Tile '+landings[0]+(result.chain?' → '+result.tile+' · '+result.chain+' links':'')+' · +'+fmt(result.score);
    }
  } else if(run.phase==='board' && (tracing || held)){
    isolate=true;
    for(const row of previewOdds(run)){
      mark(row.result.events);
      odds.set(row.landing,(odds.get(row.landing)??0)+row.probability);
    }
    landings.push(...odds.keys());
    note='Gold tiles show where the die can land.';
  }
  for(const [tile,btn] of tiles){
    btn.classList.toggle('goal',tile===goal);
    const outgoing=run.links.find(l=>l.from===tile);
    btn.classList.toggle('entry',!!outgoing);
    const label='Tile '+tile+(tile===run.tile?', your token':'')+(tile===goal?', goal':'')+(outgoing?', '+outgoing.kind+' to '+outgoing.to:'');
    if(btn.getAttribute('aria-label')!==label)btn.setAttribute('aria-label',label);
    btn.classList.toggle('pick',from===tile);
    btn.classList.toggle('muted',tile>goal);
    const chance=odds.get(tile);
    if(chance) btn.dataset.odds=Number((chance*100).toFixed(1))+'%';
    else delete btn.dataset.odds;
  }
  board.display({tile:run.tile,goal,links:run.links,contrast:prefs.contrast,focus:isolate?focus:undefined,landings,ghost});
  message(note);
}
function face(value:number) {
  const pips=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][value-1];
  return '<div class="die" aria-hidden="true">'+pips.map(n=>'<i style="grid-area:'+Math.ceil(n/3)+'/'+((n-1)%3+1)+'"></i>').join('')+'</div>';
}
function dieCard(value:number|null){
  return '<div class="dice">'+face(value??activeDie(run).faces[4])+'<div><span class="cap">'+(value?'You rolled':'Dice bag')+'</span><h2>'+(value?'Face '+value:activeDie(run).name)+'</h2></div></div>';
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
    btn.innerHTML='<span>'+d.name.replace('Loaded ','').replace(' Die','')+'</span><small>'+faces+'</small>';
    if(mode==='buy'){
      btn.dataset.purchase=d.id;
      btn.querySelector('span')!.textContent=d.name+' · '+d.cost+'g';
      btn.disabled=run.gold<d.cost;
      btn.onclick=()=>{
        const purchase=buyDie(run,d.id);
        if(!purchase.next){message(purchase.error);return}
        run=purchase.next;shop=undefined;from=undefined;hovered=undefined;
        detail=d.name+' added. Select it before rolling next blind.';
        save();render();focusAction('next');tell(detail);
      };
    }else{
      btn.dataset.die=d.id;
      btn.setAttribute('aria-pressed',String(activeDie(run).id===d.id));
      btn.onclick=()=>{
        run=equipDie(run,d.id);held=false;hovered=undefined;
        detail=d.name+' equipped. Trace shows possible landings.';
        save();render();focusAction('roll');tell(detail);
      };
    }
    row.append(btn);
  }
  action.insertBefore(row,el('hint'));
}
function profile(){
  const p=readMeta();
  const stats=document.createElement('p');
  stats.id='records';
  stats.textContent='Local records · '+p.wins+' wins in '+p.totalRunsCompleted+' finished runs. Best roll: '+fmt(p.bestScore)+' · Longest chain: '+p.bestChain+'.';
  const awards=document.createElement('p');
  awards.id='awards';
  awards.textContent=p.achievements.length?'Achievements · '+p.achievements.join(' · '):'Chain three links in one roll for your first achievement.';
  el('content').append(stats,awards);
}
function render(){
  applySettings();
  const ante=Math.floor(run.stage/3)+1;
  text('ante','Ante '+ante+' / 3');
  text('blind',blinds[run.stage%3]);
  text('layout-name',run.boardId==='brd_vipers'?'Pit of Vipers':'Classic');
  text('gold',fmt(run.gold));
  text('total',fmt(run.total));
  text('target',fmt(quota(run)));
  text('rolls',run.rolls);
  text('nudges',run.nudges);
  text('position',run.tile);
  text('seed','Seed · '+run.seed);
  const meter=el('meter');
  const pct=Math.min(100,run.total/quota(run)*100);
  meter.setAttribute('aria-valuemax',String(quota(run)));
  meter.setAttribute('aria-valuenow',String(Math.min(run.total,quota(run))));
  meter.querySelector('i')!.style.width=pct+'%';
  text('score-title',pct>=100?'Quota met ✓':'Round total');
  const boss=activeBoss(run);
  text('boss-kind',run.stage%3===2?'Active boss':'Upcoming boss');
  text('boss-name',boss.name);
  text('boss-rule',boss.rule+(boss.id==='boss_chain_dampener'?' Add links near exits to trigger again next roll.':''));
  document.querySelector<HTMLImageElement>('.seal')!.src=icon(boss.id);
  button('restart').disabled=!!fastForward;
  button('trace').disabled=!!fastForward || run.phase!=='board';
  button('trace').setAttribute('aria-pressed',String(tracing));
  let tip='';
  if(guide && run.stage===0 && !fastForward) {
    if(run.phase==='shop' && run.gold>=4 && !run.links.some(link=>link.from===28)) tip='Try a Garden Adder from 28 to 6 to extend your chain.';
    else if(run.rolls===6) tip=run.pending===null?'Roll the die to begin. Aim for the brass ladder on tile 3.':'Keep the 2. The snake multiplies your score and sends you to another ladder.';
    else if(run.rolls===5 && run.tile===28) tip=run.pending===null?'Roll again. You can steer the result by one space.':'Choose +1 to reach the ladder at 31. Nudges refresh each round.';
  }
  el('tip').hidden=!tip;
  if(tip){
    html('tip',tip+'<button id="skip-guide">Skip tutorial</button>');
    button('skip-guide').onclick=endGuide;
  }
  if(fastForward){
    action.innerHTML='<div><span class="cap">Resolving</span><h2 id="move">Walking…</h2></div><button id="skip">Skip ⇥</button><p id="readout"></p>';
    button('skip').onclick=()=>fastForward?.();
    return;
  }
  action.dataset.phase=run.phase;
  if(run.phase==='board'){
    if(run.pending===null) {
      action.innerHTML=dieCard(null)+'<button class="primary" id="roll">Roll die</button><p id="hint"></p>';
      diceRow('equip');
      button('roll').disabled=loading;
      button('roll').onclick=()=>dispatchRoll();
      const die=action.querySelector<HTMLElement>('.dice')!;
      die.onpointerenter=()=>{held=true;draw()};
      die.onpointerleave=()=>{held=false;draw()};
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
        btn.onpointerenter=preview;
        btn.onpointerleave=()=>{nudge=0;draw()};
        btn.onclick=()=>play(value);
      });
    }
  } else if(run.phase==='shop'){
    action.innerHTML='<div class="action-title"><h2>Circuit shop</h2><span class="cap">Cleared ✓</span></div><div class="buys"><button id="ladder"><span>□ Cedar Rung</span>4 gold</button><button id="snake"><span>◇ Garden Adder</span>4 gold</button></div><p id="hint"></p><p id="economy">Earn 1 gold per 5 held (max 5). Beat 2× quota for +1 or 5× for +2.</p><button id="next" class="primary">Next blind →</button>';
    diceRow('buy');
    for(const kind of ['ladder','snake'] as const) {
      const btn=button(kind);
      btn.disabled=run.gold<4;
      btn.setAttribute('aria-pressed',String(kind===shop));
      btn.onclick=()=>{
        shop=shop===kind?undefined:kind;from=undefined;
        detail=shop?'Select a free start tile, then a tile 8–30 spaces '+(shop==='ladder'?'higher.':'lower.'):'Select a piece to place it on the board.';
        render();
        if(shop)tiles.get(focusTile)?.focus({preventScroll:true});
      };
    }
    button('next').onclick=()=>{
      endGuide();shop=undefined;from=undefined;
      run=advance(run);
      detail='New blind. Your links carry over.';
      save();render();focusAction('roll');tell(detail);
    };
  } else {
    action.innerHTML='<h2>'+(run.phase==='won'?'Circuit complete':'Circuit broken')+'</h2><p>Ante '+ante+' · Best chain: '+run.maxChain+' links · '+run.draws+' rolls</p><button class="primary" id="again">Replay this seed</button><button id="fresh">New run</button>';
    const records=document.createElement('p');
    const p=readMeta();
    records.textContent='Career · '+p.wins+' wins · Best roll '+fmt(p.bestScore)+' · '+p.achievements.length+' achievements';
    action.append(records);
    button('again').onclick=()=>start(run.seed,run.boardId);
    button('fresh').onclick=()=>start(randomSeed(),run.boardId);
  }
  draw();
}
function start(seed:string,boardId:BoardId='brd_classic'){
  endGuide();fastForward=undefined;shop=undefined;from=undefined;nudge=0;hovered=undefined;held=false;
  sessionId=randomSeed()+randomSeed();
  persist('session',sessionId);
  clearRun();run=initial(seed,boardId);detail=boardId==='brd_vipers'?'Pit of Vipers · Aim for the ladder at 4, then 16.':'Reach the quota before your rolls run out.';
  save();render();focusAction('roll');tell('New run. Small Blind.');
}
function dispatchRoll(){
  if(loading || fastForward || run.pending!==null || run.phase!=='board')return;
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
  const finish=()=>{
    cancelAnimationFrame(frame);
    fastForward=undefined;
    run=next;recordProgress(sessionId,run,result.score);nudge=0;hovered=undefined;
    detail='Banked +'+fmt(result.score)+' · '+fmt(result.points)+' × '+Number(result.mult.toFixed(2))+' · '+result.chain+' links';
    if(run.phase==='shop')detail='Earned '+(run.gold-oldGold)+' gold. '+(run.boardId==='brd_vipers' && run.stage===0?'Try a ladder from 10 to 32.':'Pick a link, then two tiles.');
    synth.play(run.phase==='lost'?'loss':run.phase==='board'?'bank':'clear');
    save();render();tell(detail+' · Round total '+run.total);
    focusAction(run.phase==='board'?'roll':run.phase==='shop'?'next':'again');
    floating(run.tile,'+'+fmt(result.score));
  };
  if(prefs.reduced){finish();return}
  fastForward=finish;
  render();
  focusAction('skip');
  const tick=(time:number)=>{
    if(fastForward!==finish)return;
    const e=result.events[index];
    if(!e){finish();return}
    if(progress===0){
      const cue=e.kind==='ladder'||e.kind==='snake'||e.kind==='overdrive'?e.kind:'walk';
      if(e.linkId) {
        charges.set(e.linkId,(charges.get(e.linkId)??2)-1);links++;
        board.display({tile,goal:goalTile(run),links:run.links,contrast:prefs.contrast,charges,focus:new Set([e.linkId])});
      }
      synth.play(cue,Math.max(0,links-1));
      const label=e.kind==='overdrive'?'OVERDRIVE!':e.kind==='ladder'?'Climb':e.kind==='snake'?'Slide':e.kind==='goal'?'Summit':'Walk';
      text('move',label);
      text('readout','Tile '+e.tile+' · '+links+' links');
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
      message('Choose a free start tile from 2 to 99.');return;
    }
    from=tile;detail='From '+tile+' · Pick a tile 8–30 spaces '+(shop==='ladder'?'higher.':'lower.');draw();return;
  }
  if(from===tile){from=undefined;detail='Choose a different start tile.';draw();return}
  const purchase=buy(run,shop,from,tile);
  if(!purchase.next){message(purchase.error);return}
  detail='Placed '+from+' → '+tile+'. Links persist between rounds.';
  run=purchase.next;shop=undefined;from=undefined;hovered=undefined;
  save();render();tell(detail);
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
  btn.onpointerenter=()=>{hovered=tile;draw()};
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
button('help').onclick=()=>{
  html('content','<h2 id="dialog-title">The great circuit</h2><img class="art" alt="" src="'+import.meta.env.BASE_URL+'assets/pixel/serpent.svg"><p><b>Beat the quota, not the board.</b> Each step earns 3 points. Ladders add points. Snakes multiply them. Both can trigger twice per roll.</p><p>Keep the die or spend a nudge to adjust it by one. Each roll banks its own points × multiplier. Ten links double the multiplier. Reaching the crown ends the blind early with 50 bonus points.</p><p>After a clear, buy links by picking a start and an end tile. Wire exits to other entries. Buy loaded dice to narrow the possible faces, then switch freely before rolling. Beat three blinds in each of three antes.</p><p><kbd>Space</kbd> roll, keep or skip · <kbd>← →</kbd> pick nudges · <kbd>Enter</kbd> select · <kbd>Esc</kbd> cancel placement. Turn on Trace to highlight reachable chains.</p>');
  dialog.showModal();
};
button('options').onclick=()=>{
  const labels={muted:'Mute sound',contrast:'High contrast',reduced:'Reduced motion'};
  html('content','<h2 id="dialog-title">Settings</h2>'+settings.map(key=>'<label class="options">'+labels[key]+'<input id="'+key+'" type="checkbox" '+(prefs[key]?'checked':'')+'></label>').join(''));
  profile();
  for(const key of settings){
    const input=el<HTMLInputElement>(key);
    input.onchange=()=>{
      prefs[key]=input.checked;persist(key,input.checked?'yes':'no');applySettings();
      if(prefs.reduced)fastForward?.();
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
button('restart').onclick=()=>{
  html('content','<h2 id="dialog-title">Start a new run?</h2><p>This replaces the saved run. Repeat a seed to replay its dice sequence.</p><form id="new-game"><label for="layout">Starting board</label><select id="layout"><option value="brd_classic">Classic 10×10</option><option value="brd_vipers">Pit of Vipers · challenge</option></select><button type="button" id="daily">Daily practice · UTC</button><label>Seed (optional)<input id="seed-input" maxlength="32" placeholder="Random seed" autocomplete="off"></label><button class="primary">Start run</button></form>');
  el<HTMLSelectElement>('layout').value=run.boardId??'brd_classic';
  button('daily').onclick=()=>{
    const daily=new Date().toISOString().slice(0,10);
    el<HTMLInputElement>('seed-input').value=daily;
    text('daily','Daily practice · '+daily+' UTC');
  };
  el('new-game').onsubmit=e=>{e.preventDefault();dialog.close();start(el<HTMLInputElement>('seed-input').value.trim()||randomSeed(),el<HTMLSelectElement>('layout').value as BoardId)};
  dialog.showModal();
};
document.addEventListener('keydown',e=>{
  if(dialog.open || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey)return;
  if(e.key==='Escape' && shop){
    shop=undefined;from=undefined;detail='Select a board piece.';render();return;
  }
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
render();
new Phaser.Game({type:Phaser.AUTO,width:1000,height:1000,parent:'game',backgroundColor:'#0d1017',scene:[board],audio:{noAudio:true},banner:false,input:{keyboard:false,mouse:false,touch:false},render:{antialias:true}});
