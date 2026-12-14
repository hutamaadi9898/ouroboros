import type { Link } from './board';
import { resolveRoll } from './chainResolver';
import { buy, type Run } from './runState';

export function previewPlacement(run:Run,kind:Link['kind'],from:number,to:number) {
  const purchase = buy(run,kind,from,to);
  if (!purchase.next) return null;
  const {chain,points,mult,score,events} = resolveRoll({tile:from,steps:[0],links:purchase.next.links});
  const visited = new Set([from]);
  const loops = events.some(event => {
    if (!event.linkId) return false;
    if (visited.has(event.tile)) return true;
    visited.add(event.tile);
    return false;
  });
  return {links:chain,points,mult,score,loops};
}
