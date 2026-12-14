import type { Link } from './board';
import { advance, buy, commit, initial, resolveMove, roll, type Run } from './runState';

export type LabNudge = -1 | 0 | 1;
export type LabOption = {
  nudge:LabNudge;
  label:string;
  landing:number;
  tile:number;
  path:readonly number[];
  points:number;
  mult:number;
  score:number;
  chain:number;
  explanation:string;
};
export type LabPuzzle = {
  id:'route' | 'nudge' | 'odd-tax';
  title:string;
  prompt:string;
  rule:string;
  tile:number;
  face:number;
  links:readonly Link[];
  options:readonly LabOption[];
  best:LabNudge;
  explanation:string;
  diagramAlt:string;
};

type Lesson = Pick<LabPuzzle,'id'|'title'|'prompt'|'rule'|'explanation'|'diagramAlt'>;
const choices = [[-1,'−1'],[0,'Keep'],[1,'+1']] as const;

function practiceBoard(seed:string,stage:3|8,placements:[number,number][]):Run {
  let shop:Run = {...initial(seed,'brd_classic',1,false,stage===8),stage:stage-1,phase:'shop',rolls:0,draws:stage*6,gold:placements.length*4};
  for (const [from,to] of placements) {
    const purchase = buy(shop,from>to?'snake':'ladder',from,to);
    if (!purchase.next) throw new Error(purchase.error);
    shop = purchase.next;
  }
  return advance(shop);
}

function puzzle(run:Run,lesson:Lesson,feedback:[string,string,string]):LabPuzzle {
  const face = run.pending;
  if (face===null) throw new Error('Circuit Lab needs a rolled die');
  const options = choices.map(([nudge,label],index):LabOption=>{
    const outcome = commit(run,nudge);
    if (!outcome) throw new Error('Invalid practice move: '+lesson.id);
    const {tile,points,mult,score,chain,events} = outcome.result;
    const landing = run.tile+face+nudge;
    const path = [landing,...events.filter(e=>e.linkId).map(e=>e.tile)];
    return {nudge,label,landing,tile,path,points,mult,score,chain,explanation:feedback[index]};
  });
  const winners = options.filter(o=>o.score===Math.max(...options.map(choice=>choice.score)));
  if (winners.length!==1) throw new Error('Ambiguous Circuit Lab solution: '+lesson.id);
  const entries = new Set(options.flatMap(o=>o.path));
  const links = run.links.filter(link=>entries.has(link.from)).map(link=>
    resolveMove(run,link.from,0).chain ? {...link} : {...link,frozen:true}
  );
  return {...lesson,tile:run.tile,face,links,options,best:winners[0].nudge};
}

function oddTaxTurn() {
  let run = practiceBoard('lab-1290',8,[[27,7],[7,26],[28,3],[29,57]]);
  for (let i=0;i<5;i++) run=commit(roll(run),0)!.next;
  return roll(run);
}

export const circuitLab:readonly LabPuzzle[] = [
  puzzle(roll(initial('FIRST-30')),{
    id:'route',title:'First circuit',prompt:'Which move scores the most?',
    rule:'Walk for 3 points per step. Climb for 5 per tile. A snake multiplies the whole roll by 1.5.',
    diagramAlt:'Tiles 2 and 4 are empty. From 3, climb to 21, slide to 9, then climb to 28.',
    explanation:'The two climbs add 185 to your 6 walking points. The snake multiplies 191 by 1.5, rounded down to 286.'
  },[
    'One step ends on an empty tile. No links fire.',
    'The ladder on 3 leads to a snake and a second ladder.',
    'You pass over the ladder on 3. Only the tile you land on triggers a link.'
  ]),
  puzzle(roll(practiceBoard('lab-nudge-1',3,[[4,28],[5,35]])),{
    id:'nudge',title:'The longer way',prompt:'Can you beat the tallest ladder?',
    rule:'Keep the die or change it by one. Each link can lead straight into another.',
    diagramAlt:'Ladders lead from 4 to 28 and from 5 to 35. From 6, climb to 25, slide to 14, then climb to 38.',
    explanation:'Two climbs add 215 to your 15 walking points. The snake turns 230 into 345.'
  },[
    'The ladder on 4 adds 120 points, then stops at 28.',
    'The tallest ladder adds 150 points, but there’s no multiplier.',
    'Landing on 6 connects two climbs through the snake on 25.'
  ]),
  puzzle(oddTaxTurn(),{
    id:'odd-tax',title:'The Odd Tax',prompt:'Which move pays the most under this boss?',
    rule:'Snakes with even-numbered heads are asleep. Odd heads still multiply by 1.5.',
    diagramAlt:'From 27, slide to 7 and climb to 26. The snake from 28 to 3 is disabled. From 29, climb to 57.',
    explanation:'At 27, the snake multiplies 104 points into 156. The ladder on 29 pays 155. One point decides it.'
  },[
    'The snake on 27 still works. It leads to the ladder at 7.',
    'The snake on 28 is asleep. Only the 12 walking points count.',
    'The ladder adds 140 to your 15 walking points. That’s one short.'
  ])
];
