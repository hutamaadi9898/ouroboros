import './lab.css';
import { circuitLab, type LabOption, type LabPuzzle } from './core/circuitLab';

const byId = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T;
const choices = byId('choices');
const feedback = byId('feedback');
const retry = byId<HTMLButtonElement>('retry');
const next = byId<HTMLAnchorElement>('next');
const scoring = byId<HTMLDetailsElement>('scoring');
const diagram = byId<HTMLImageElement>('diagram');
const pips = [[5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]];
const svg = 'http://www.w3.org/2000/svg';

function tag<T extends keyof HTMLElementTagNameMap>(name:T, value:string, className = '') {
  const element = document.createElement(name);
  element.textContent = value;
  element.className = className;
  return element;
}

function direction(up:boolean) {
  const icon = document.createElementNS(svg,'svg');
  icon.setAttribute('viewBox','0 0 18 18');
  icon.classList.add(up ? 'ladder' : 'snake');
  const arrow = document.createElementNS(svg,'path');
  arrow.setAttribute('d',up ? 'M3 15 15 3M4 3h11v11' : 'M3 3l12 12M4 15h11V4');
  icon.append(arrow);
  return icon;
}

function select(puzzle:LabPuzzle, option:LabOption, button:HTMLButtonElement) {
  const best = option.nudge === puzzle.best;
  choices.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed',String(item === button)));
  button.classList.toggle('best',best);
  button.querySelector('.tally')!.textContent = option.score+' pts';
  const result = tag('div','',best ? 'result best' : 'result');
  result.append(tag('b',option.score+' pts'), tag('strong',best ? 'Best move' : 'Finish on '+option.tile));
  const math = tag('p',option.points+' × '+option.mult+' → '+option.score+' · '+(best?'Finish on '+option.tile:option.chain+' '+(option.chain===1?'link':'links')),'math');
  feedback.replaceChildren(result,math,tag('p',option.explanation));
  if (best) feedback.append(tag('p',puzzle.explanation));
  retry.hidden = false;
  retry.onclick = () => {
    setChoices(puzzle);
    choices.querySelector<HTMLButtonElement>('[data-nudge="'+option.nudge+'"]')!.focus({preventScroll:true});
    window.scrollTo(0,0);
  };
  byId('outcome').scrollIntoView({block:'nearest'});
}

function optionButton(puzzle:LabPuzzle, option:LabOption) {
  const button = tag('button','','choice');
  button.dataset.nudge = String(option.nudge);
  button.setAttribute('aria-pressed','false');
  const path = tag('span',String(option.landing),'path');
  path.setAttribute('aria-hidden','true');
  const spoken = ['Land on tile '+option.landing];
  option.path.slice(1).forEach((tile,i) => {
    const up = tile > option.path[i];
    path.append(direction(up),String(tile));
    spoken.push((up?'climb':'slide')+' to '+tile);
  });
  if (puzzle.links.some(link=>link.frozen && link.from===option.landing)) {
    path.append(tag('span','Snake asleep','blocked'));
    spoken.push('snake asleep');
  }
  button.append(tag('b',option.label),path,tag('span',spoken.join(', '),'sr'),tag('span','','tally'));
  button.onclick = () => select(puzzle,option,button);
  return button;
}

function setChoices(puzzle:LabPuzzle) {
  choices.replaceChildren(...puzzle.options.map(option => optionButton(puzzle,option)));
  feedback.replaceChildren();
  retry.hidden = true;
}

function showPuzzle() {
  const index = Math.max(0,circuitLab.findIndex(p => '#'+p.id === location.hash));
  const puzzle = circuitLab[index];
  const following = circuitLab[index+1];
  document.querySelectorAll<HTMLAnchorElement>('nav a').forEach(link => {
    if (link.hash === '#'+puzzle.id) link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  });
  byId('puzzle-title').textContent = puzzle.title;
  byId('prompt').textContent = puzzle.prompt;
  byId('rule').textContent = puzzle.rule;
  scoring.hidden = index === 0;
  scoring.open = false;
  scoring.querySelector('p')!.textContent = circuitLab[0].rule;
  diagram.hidden = false;
  diagram.src = './assets/edition/lab-'+puzzle.id+'.svg';
  diagram.alt = puzzle.diagramAlt;
  byId('tile').textContent = String(puzzle.tile);
  byId('face').textContent = String(puzzle.face);
  byId('die').replaceChildren(...pips[puzzle.face-1].map(cell => {
    const dot = tag('i','');
    dot.style.gridArea = Math.ceil(cell / 3)+' / '+((cell-1)%3+1);
    return dot;
  }));
  setChoices(puzzle);
  next.href = following ? '#'+following.id : './';
  next.querySelector('span')!.textContent = following ? 'Next puzzle' : 'Back to menu';
  document.title = puzzle.title+' · Circuit Lab · Ouroboros';
}

choices.onkeydown = event => {
  const step = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 0;
  if (!step || event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  const buttons = Array.from(choices.querySelectorAll('button'));
  const index = buttons.findIndex(button => button === event.target);
  buttons[(index + step + buttons.length) % buttons.length].focus();
};
diagram.onerror = () => { diagram.hidden = true };
window.addEventListener('hashchange',() => {
  showPuzzle();
  byId('puzzle-title').focus({preventScroll:true});
  window.scrollTo(0,0);
});
showPuzzle();
