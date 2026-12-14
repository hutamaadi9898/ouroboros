import type { Link } from './board';
import { advance, buy, goalTile, resolveMove, type Run } from './runState';

export function previewPlacement(run:Run,kind:Link['kind'],from:number,to:number) {
  const purchase = buy(run,kind,from,to);
  if (!purchase.next) return null;
  const next = advance(purchase.next);
  if (from >= goalTile(next)) return {links:0,points:0,mult:1,score:0,loops:false};
  const {chain,points,mult,score,events} = resolveMove(next,from,0);
  const visited = new Set([from]);
  const loops = events.some(event => {
    if (!event.linkId) return false;
    if (visited.has(event.tile)) return true;
    visited.add(event.tile);
    return false;
  });
  return {links:chain,points,mult,score,loops};
}
