import './codex.css';
import ladders from './data/ladders.json';
import snakes from './data/snakes.json';
import dice from './data/dice.json';
import bosses from './data/bosses.json';
import relics from './data/totems_and_glyphs.json';
import { dice as playableDice, playableBossIds } from './core/runState';

type RawEntry = {id:string; name:string; effect?:string; rarity?:string; tier?:string; rule?:string; special?:string; counterplay?:string; cost?:number};
type Entry = RawEntry & { category:string; icon:string; playable:boolean; description:string };
const available = new Set(['lad_wooden','snk_garden',...playableDice.map(die => die.id),...playableBossIds]);
const liveRules:Record<string,string> = {
  lad_wooden:'Gain 5 points per tile climbed. The ladder from 3 to 21 on Classic adds 90 points.',
  snk_garden:'Each slide multiplies this roll’s score by 1.5. Land on a ladder to keep the chain going.',
  die_standard:'Roll 1 to 6 with equal odds. Both boards start with this die.',
  die_evens:'Roll 2, 4 or 6 with equal odds. Pit of Vipers includes this die in your starting bag.',
  die_odds:'Roll 1, 3 or 5 with equal odds. On Classic, a 5 from tile 1 takes you to the ladder on 6.',
  boss_short_board:'The finish moves to tile 75. Reaching it adds 50 points and ends the blind.',
  boss_heavy_dice:'Each roll loses 1 before you can nudge. A 1 stays a 1.',
  boss_chain_dampener:'Chains stop at 6 links instead of 12. Overdrive is off for this blind.',
  boss_short_fuse:'In Shifting Table, you get 4 rolls instead of 6. The quota is 15% lower.',
  boss_quicksand:'In Shifting Table, landing your die on an empty tile halves that roll’s score and costs 1 nudge if you have one.',
  boss_parity_lock:'In Shifting Table, snakes with heads on even tiles do not trigger.'
};
const liveHints:Record<string,string> = {
  boss_short_board:'If you still need points, use a snake to send your token back to a ladder well below 75.',
  boss_heavy_dice:'On Classic, nudge an opening 1 up to 2 to reach the ladder on tile 3.',
  boss_chain_dampener:'Place a ladder within six steps of your sixth link’s exit so the next roll can start a new chain.',
  boss_short_fuse:'With four rolls, spend a nudge early if it gets you to a ladder.',
  boss_quicksand:'The Mire halves empty landings. Use Trace before rolling to see which die can reach a link.',
  boss_parity_lock:'On Classic, the snake on 21 still takes you to 9. The snake on 42 no longer moves you.'
};
const groups: [string, RawEntry[], string?][] = [
  ['Ladders',ladders,'ladder'],['Snakes',snakes,'snake'],['Dice',dice],['Bosses',bosses],
  ['Totems',relics.board_totems],['Glyphs',relics.tile_glyphs]
];
const entries: Entry[] = groups.flatMap(([category,group,icon]) => group.map(entry => ({
  ...entry,
  category,
  icon:icon ?? entry.id,
  playable:available.has(entry.id),
  description:liveRules[entry.id] ?? entry.effect ?? entry.rule ?? entry.special ?? 'No special effect.',
  counterplay:liveHints[entry.id] ?? entry.counterplay
}))).sort((a,b)=>Number(b.playable)-Number(a.playable));
const playableCount = entries.filter(entry => entry.playable).length;
document.querySelector<HTMLElement>('#coverage')!.textContent =
  playableCount+' entries are playable. The other '+(entries.length-playableCount)+' are design notes.';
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
  const description = tag('p','description',entry.description);
  const stats = tag('div','stats');
  stats.append(tag('span',entry.playable ? 'pill live' : 'pill',entry.playable ? 'Playable now' : 'Design catalog'));
  if (typeof entry.cost==='number') stats.append(tag('span','price',entry.cost ? entry.cost+' gold' : 'Starter'));
  article.append(header,description);
  if (entry.counterplay) {
    const tip = tag('details','tip');
    tip.append(tag('summary','','Counterplay'),tag('p','',entry.counterplay));
    article.append(tip);
  }
  article.append(stats);
  return article;
}
function render(event?:Event) {
  const first = cards.firstElementChild;
  const pastFirst = event && first && first.getBoundingClientRect().bottom <= 0;
  const needle = query.value.toLowerCase().trim();
  const matches = entries.filter(entry => (!selector.value || entry.category===selector.value)
    && (!playable.checked || entry.playable)
    && [entry.name,entry.category,entry.description,entry.counterplay].join(' ').toLowerCase().includes(needle));
  result.textContent = matches.length ? matches.length+' of '+entries.length+' entries' : 'No matching entries. Try another term or category.';
  cards.replaceChildren(...matches.map(card));
  if (pastFirst) result.scrollIntoView({block:'start'});
}
query.addEventListener('input',render);
selector.addEventListener('change',render);
playable.addEventListener('change',render);
render();
