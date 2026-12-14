import type { Link } from './board';
import { big, multiply } from './scoring';
import type { BigNum } from '../data/schemas';

export type Event = { kind: 'walk' | 'ladder' | 'snake' | 'overdrive' | 'goal' | 'warp' | 'magnet' | 'spring'; tile: number; linkId?: string; value?: number };
export type RollInput = {
  tile: number;
  steps: readonly number[];
  links: readonly Link[];
  goal?: number;
  charges?: number;
  chainCap?: number;
  overdriveAt?: number;
  boss?: 'gravity' | 'dampener' | 'mire';
  wards?: readonly number[];
  brakes?: readonly number[];
  springs?: readonly number[];
  warps?: Readonly<Record<number,number>>;
  choices?: readonly number[];
};

type Choice = { id: string; options:[number,number] };

export function resolveRoll(input: RollInput) {
  const { steps, links, goal=100, charges=2, chainCap=12, overdriveAt=10, boss, wards=[], brakes=[], springs=[], warps={}, choices=[] } = input;
  let tile = input.tile;
  if (!Number.isInteger(goal) || goal > 100 || !Number.isInteger(tile) || tile < 1 || tile > goal || !steps.every(Number.isSafeInteger)) throw new RangeError('Invalid roll geometry');
  if (![charges, chainCap, overdriveAt].every(n => Number.isSafeInteger(n) && n >= 0)) throw new RangeError('Invalid link limits');
  if (!links.every(l => [l.from, l.to, l.toAlt ?? l.to].every(t => Number.isInteger(t) && t >= 1 && t <= 100))) throw new RangeError('Invalid link geometry');
  let points = 0, mult = 1, chain = 0, choiceIndex = 0;
  let largeMult: BigNum | undefined;
  const scale = (factor:number) => {
    if (largeMult || !Number.isFinite(mult * factor)) {
      largeMult = multiply(largeMult ?? big(mult),big(factor));
      mult = Number.MAX_VALUE;
    } else {
      mult *= factor;
    }
  };
  let warped = false, mire = false;
  const cap = boss === 'dampener' ? Math.min(chainCap, 6) : chainCap;
  const events: Event[] = [];
  const remaining = new Map(links.map(link => [link.id, link.coil ? Math.min(charges,1) : charges]));
  const active = links.flatMap((l):Link[] => {
    if (l.frozen && !wards.includes(l.from)) return [];
    if (boss !== 'gravity' || l.kind !== 'ladder' || wards.includes(l.from)) return [l];
    const tops = l.toAlt === undefined ? [l.to] : [l.to,l.toAlt];
    return tops.map(from => ({ ...l, from, to:l.from, toAlt:undefined }));
  });
  const ready = (l:Link) => (remaining.get(l.id) ?? 0) > 0;
  const direct = () => active.find(l => l.from === tile && l.kind === 'ladder' && ready(l))
    ?? active.find(l => l.from === tile && ready(l));
  const output = (choice?:Choice) => {
    const raw = choice ? 0 : Math.floor(points * mult);
    const score = Math.min(Number.MAX_VALUE,raw);
    const scoreBig = !choice && (largeMult || !Number.isFinite(raw)) ? multiply(big(points),largeMult ?? big(mult)) : big(score);
    return {tile, points, mult, chain, score, scoreBig, finished:tile === goal, events, choice, mire};
  };
  for (const step of steps) {
    const target = Math.min(goal, Math.max(1, tile + step));
    if (step === 0 && tile === 1) points += 30;
    while (tile !== target) {
      tile += Math.sign(target - tile);
      points += 3;
      events.push({kind:'walk',tile,value:3});
      if (brakes.includes(tile)) break;
    }
    if (tile === goal) break;
    if (!direct() && springs.includes(tile)) {
      tile = Math.min(goal,tile + 3);
      events.push({kind:'spring',tile});
    }
    if (tile === goal) break;
    if (!direct()) {
      const magnet = active.filter(l => l.magnet && l.from < goal && Math.abs(l.from - tile) === 1 && ready(l))
        .sort((a,b) => Number(a.kind === 'snake') - Number(b.kind === 'snake') || b.from - a.from)[0];
      if (magnet) {
        tile = magnet.from;
        events.push({kind:'magnet',tile,linkId:magnet.id});
      } else if (boss === 'mire' && !warps[tile] && !brakes.includes(tile) && !wards.includes(tile)) {
        mire = true;
      }
    }
    while (tile !== goal && chain < cap) {
      const link = direct();
      if (!link) {
        const exit = warps[tile];
        if (warped || !Number.isInteger(exit) || exit < 1 || exit > goal) break;
        warped = true;
        tile = exit;
        events.push({kind:'warp',tile});
        continue;
      }
      let dest = link.to;
      if (link.toAlt !== undefined) {
        const selected = choices[choiceIndex++];
        if (selected !== link.to && selected !== link.toAlt) return output({ id:link.id, options:[link.to,link.toAlt] });
        dest = selected;
      }
      remaining.set(link.id, remaining.get(link.id)! - 1);
      chain++;
      if (link.coil) {
        tile = input.tile;
        points *= 2;
        events.push({kind:'snake',tile,linkId:link.id,value:1});
        continue;
      }
      tile = Math.min(dest,goal);
      const value = link.kind === 'ladder' ? Math.abs(tile-link.from) * (link.rate ?? 5) : link.mult ?? 1.5;
      if (link.kind === 'ladder') points += value;
      else scale(value);
      events.push({kind:link.kind,tile,linkId:link.id,value});
    }
    if (tile === goal) break;
  }
  if (chain >= overdriveAt && boss !== 'dampener') {
    scale(2);
    events.push({kind:'overdrive',tile,value:2});
  }
  if (tile === goal) {
    points += 50;
    events.push({kind:'goal',tile,value:50});
  }
  if (mire) scale(.5);
  return output();
}
