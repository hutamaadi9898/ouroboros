import './codex.css';
import ladders from './data/ladders.json';
import snakes from './data/snakes.json';
import dice from './data/dice.json';
import bosses from './data/bosses.json';
import relics from './data/totems_and_glyphs.json';
import { dice as playableDice, playableBossIds } from './core/runState';

type RawEntry = {id:string; name:string; effect?:string; rarity?:string; tier?:string; rule?:string; special?:string; counterplay?:string; cost?:number};
type Entry = RawEntry & { category:string; icon:string; playable:boolean };
const available = new Set(['lad_wooden','snk_garden',...playableDice.map(die => die.id),...playableBossIds]);
const liveHints:Record<string,string> = {
  boss_short_board:'Build low loops so your token stays below tile 75 and you can use all six rolls.',
  boss_heavy_dice:'Plan for the shorter, amended die faces. Spend a nudge only when it opens a better route.',
  boss_chain_dampener:'The chain stops after six links. Focus on short, high-value circuits and build more entry ladders near their exits.',
  boss_short_fuse:'This Shifting Table boss gives four rolls and a lower quota. Build routes you can reach immediately.',
  boss_quicksand:'This Shifting Table boss halves empty landings. Trace each die and save nudges for active entries.',
  boss_parity_lock:'Even-headed snakes are disabled. Check where an odd-headed snake can reconnect your ladders.'
};
const groups: [string, RawEntry[], string?][] = [
  ['Ladders',ladders,'ladder'],['Snakes',snakes,'snake'],['Dice',dice],['Bosses',bosses],
  ['Totems',relics.board_totems],['Glyphs',relics.tile_glyphs]
];
const entries: Entry[] = groups.flatMap(([category,group,icon]) => group.map(entry => ({...entry,category,icon:icon ?? entry.id,playable:available.has(entry.id)})));
const query = document.querySelector<HTMLInputElement>('#query')!;
const selector = document.querySelector<HTMLSelectElement>('#category')!;
const playable = document.querySelector<HTMLInputElement>('#playable')!;
const cards = document.querySelector<HTMLElement>('#cards')!;
const result = document.querySelector<HTMLElement>('#result')!;
selector.append(new Option('All categories',''), ...groups.map(([group]) => new Option(group,group)));
function tag<T extends keyof HTMLElementTagNameMap>(name:T,className:string,value?:string) {
  const el = document.createElement(name);
  el.className = className;
  if (value) el.textContent=value;
  return el;
}
function card(entry:Entry) {
  const article = tag('article','card');
  const icon = tag('img','icon');
  icon.src = entry.playable || entry.category === 'Dice' ? './assets/edition/'+entry.id.replaceAll('_','-')+'.svg' : './assets/icons/'+entry.icon+'.svg';
  icon.alt = '';
  icon.loading = 'lazy';
  icon.width=48;
  icon.height=48;
  const header = tag('div','card-head');
  const title = tag('div','card-title');
  title.append(tag('p','meta',[entry.category,entry.rarity ?? entry.tier].filter(Boolean).join(' · ')),tag('h2','',entry.name));
  header.append(icon,title);
  const description = tag('p','description',entry.effect ?? entry.rule ?? entry.special ?? 'No special effect.');
  const stats = tag('div','stats');
  stats.append(tag('span',entry.playable ? 'pill live' : 'pill',entry.playable ? 'Playable now' : 'Design catalog'));
  if (typeof entry.cost==='number') stats.append(tag('span','price',entry.cost ? entry.cost+' gold' : 'Starter'));
  article.append(header,description);
  if (entry.counterplay) {
    const tip = tag('details','tip');
    tip.append(tag('summary','','Counterplay'),tag('p','',liveHints[entry.id] ?? entry.counterplay));
    article.append(tip);
  }
  article.append(stats);
  return article;
}
function render() {
  const needle = query.value.toLowerCase().trim();
  const matches = entries.filter(entry => (!selector.value || entry.category===selector.value)
    && (!playable.checked || entry.playable)
    && [entry.name,entry.category,entry.effect,entry.rule,entry.special,entry.counterplay].join(' ').toLowerCase().includes(needle));
  result.textContent = matches.length ? matches.length+' of '+entries.length+' entries' : 'No matching entries. Try another term or category.';
  cards.replaceChildren(...matches.map(card));
}
query.addEventListener('input',render);
selector.addEventListener('change',render);
playable.addEventListener('change',render);
render();
