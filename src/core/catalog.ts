import ladders from '../data/ladders.json';
import snakes from '../data/snakes.json';
import dice from '../data/dice.json';
import bosses from '../data/bosses.json';
import relics from '../data/totems_and_glyphs.json';
import boards from '../data/starting_boards.json';
import ranks from '../data/coil_ranks.json';
import csv from '../data/ante_quotas.csv?raw';

export const catalog = {ladders, snakes, dice, bosses, boards, ranks, totems:relics.board_totems, glyphs:relics.tile_glyphs};
export const anteTable = csv.trim().split(/\r?\n/).slice(1).map(row => row.split(',').slice(2,6).map(Number));

function check(valid:unknown, record:string): asserts valid {
  if (!valid) throw new Error('Invalid Ouroboros catalog: ' + record);
}

export function validateCatalogs(data: typeof catalog = catalog) {
  const families = [
    [data.ladders,18,'lad_'],[data.snakes,18,'snk_'],[data.dice,18,'die_'],
    [data.boards,6,'brd_'],[data.totems,16,'tot_'],[data.glyphs,10,'gly_'],[data.bosses,16,'']
  ] as const;
  const ids = new Set<string>();
  for (const [items, count, prefix] of families) {
    check(Array.isArray(items) && items.length === count, prefix || 'boss');
    for (const item of items) {
      check(typeof item.id === 'string' && item.id.startsWith(prefix) && !ids.has(item.id), item.id);
      ids.add(item.id);
      check(typeof item.name === 'string' && item.name.trim().length > 0, item.id);
      if ('cost' in item) check(Number.isInteger(item.cost) && item.cost >= 0, item.id);
      if ('rarity' in item) check(['Starter','Common','Uncommon','Rare','Mythic'].includes(item.rarity), item.id);
      if ('params' in item) check(item.params && typeof item.params === 'object' && !Array.isArray(item.params), item.id);
    }
  }
  for (const l of data.ladders) check(l.min_span > 0 && l.max_span >= l.min_span && l.base_rate > 0, l.id);
  for (const s of data.snakes) check((s.id === 'snk_ouroboros' ? s.min_drop === 0 && s.max_drop === 0 : s.min_drop > 0 && s.max_drop >= s.min_drop) && s.mult >= 1, s.id);
  for (const d of data.dice) check(d.faces.length === 6 && d.faces.every(f => Number.isInteger(f) || /^(LAST|LOOP|\d+\+\d+)$/.test(String(f))), d.id);
  for (const b of data.bosses) {
    check(b.min_ante > 0 && b.max_ante >= b.min_ante && b.conflict_ids.every(id => id !== b.id && data.bosses.some(other => other.id === id)), b.id);
  }
  for (const board of data.boards) {
    check([8,10].includes(board.grid_size) && board.goal_tile === board.grid_size ** 2 && board.dice.every(id => data.dice.some(d => d.id === id)),board.id);
    const anchors = new Set<number>();
    for (const [links, defs, direction] of [[board.ladders,data.ladders,1],[board.snakes,data.snakes,-1]] as const) {
      if (links === 'procedural_4') continue;
      check(Array.isArray(links), board.id);
      for (const [from,to,id] of links) {
        check(typeof from === 'number' && typeof to === 'number' && Number.isInteger(from) && Number.isInteger(to) && from > 1 && to > 1 && from < board.goal_tile && to < board.goal_tile && (to-from)*direction > 0 && !anchors.has(from) && defs.some(def => def.id === id), board.id);
        anchors.add(from);
      }
    }
  }
  check(data.ranks.length === 8 && data.ranks.every((rank,index) => rank.rank === index+1 && rank.cumulative_modifiers.all_quota_mult >= 1), 'coil ranks');
  check(anteTable.length === 15 && anteTable.every(([small,large,boss,gold]) => small > 0 && small < large && large < boss && gold > 0), 'quotas');
}
