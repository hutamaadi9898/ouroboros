export type Size = 8 | 10;
export type Link = {
  id: string;
  kind: 'ladder' | 'snake';
  from: number;
  to: number;
  rate?: number;
  mult?: number;
  min?: number;
  max?: number;
  toAlt?: number;
  magnet?: boolean;
  frozen?: boolean;
  coil?: boolean;
};

export function coordinates(tile: number, size: Size) {
  const row = Math.floor((tile - 1) / size);
  const col = (tile - 1) % size;
  return { row: size - 1 - row, col: row % 2 ? size - 1 - col : col };
}

export function placement(link: Link, links: readonly Link[], goal: number): string | null {
  const exits = link.toAlt === undefined ? [link.to] : [link.to,link.toAlt];
  if (![link.from,...exits].every(t => Number.isInteger(t) && t > 1 && t < goal)) return 'Choose interior tiles';
  if (links.some(item => item.from === link.from || item.id === link.id)) return 'An outgoing link already exists';
  if (link.toAlt !== undefined && (link.kind !== 'ladder' || link.toAlt === link.to)) return 'Select two different tops';
  if (link.coil) return link.kind === 'snake' && link.from === link.to ? null : 'A Coil occupies one tile';
  for (const to of exits) {
    const span = (to - link.from) * (link.kind === 'ladder' ? 1 : -1);
    if (span < Math.max(1,link.min ?? 1) || span > (link.max ?? goal)) return 'Outside the allowed span';
  }
  return null;
}

export function shiftSnakes(links: readonly Link[], wards: readonly number[] = [], goal = 100) {
  const shifted = links.map(link => ({ ...link }));
  for (const snake of shifted.filter(l => l.kind === 'snake').sort((a,b) => b.from-a.from)) {
    if (wards.includes(snake.from) || snake.from + 1 >= goal || snake.to + 1 >= goal) continue;
    if (shifted.some(other => other !== snake && (other.from === snake.from+1 || other.from === snake.to+1))) continue;
    snake.from++;
    snake.to++;
  }
  return shifted;
}
