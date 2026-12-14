import { boardIds, coilRanks, dice, dieBag, rollLimit, type Run } from './runState';
import { placement, type Link } from './board';

type Store = Pick<Storage,'getItem'|'setItem'|'removeItem'>;
const current = 'ouroboros_save_v1';
const temporary = 'ouroboros_save_tmp';
const backup = 'ouroboros_save_backup';

function checksum(payload: string) {
  let hash = 2166136261;
  for (let i=0;i<payload.length;i++) hash = Math.imul(hash ^ payload.charCodeAt(i),16777619);
  return (hash >>> 0).toString(16).padStart(8,'0');
}

function validLink(link: Link, index: number, links: Link[]) {
  return link && typeof link.id === 'string' && ['ladder','snake'].includes(link.kind)
    && [link.mult,link.rate,link.min,link.max].every(x => x === undefined || (Number.isFinite(x) && x > 0 && x < 1000))
    && !placement(link,links.slice(0,index),100);
}

function validDice(run:Run) {
  if (run.bag !== undefined && !Array.isArray(run.bag)) return false;
  const bag = dieBag(run);
  return bag.length <= 3 && bag.includes('die_standard') && new Set(bag).size === bag.length
    && bag.every(id => dice.some(d => d.id === id))
    && (run.dieId === undefined || bag.includes(run.dieId));
}

function validChallenge(run:Run) {
  if (run.coilRank !== undefined && !coilRanks.includes(run.coilRank)) return false;
  if (run.singleLink === undefined || run.singleLink === false) return run.lastLinkStage === undefined;
  if (run.singleLink !== true || run.coilRank !== 2) return false;
  const placed = run.links.filter(link => link.id.startsWith('bought-')).length;
  if (run.lastLinkStage === undefined) return placed === 0;
  return Number.isInteger(run.lastLinkStage) && run.lastLinkStage >= 0 && run.lastLinkStage <= 7
    && (run.lastLinkStage < run.stage || (run.lastLinkStage === run.stage && run.phase === 'shop'))
    && placed > 0 && placed <= run.lastLinkStage + 1;
}

function validRun(run: Run) {
  return run && typeof run.seed === 'string' && run.seed.length <= 4096
    && (run.boardId === undefined || boardIds.includes(run.boardId)) && validDice(run)
    && [run.draws,run.stage,run.tile,run.rolls,run.nudges,run.total,run.gold,run.maxChain].every(x => Number.isSafeInteger(x) && x >= 0)
    && run.stage <= 8 && run.draws <= 54 && run.tile >= 1 && run.tile <= (run.stage === 2 ? 75 : 100)
    && (run.shuffle === undefined || typeof run.shuffle === 'boolean')
    && run.rolls <= rollLimit(run) && run.nudges <= 2 && run.maxChain <= 12
    && ['board','shop','lost','won'].includes(run.phase) && (run.phase === 'board') === (run.rolls > 0)
    && (run.phase !== 'shop' || run.stage < 8)
    && (run.pending === null || (run.phase === 'board' && Number.isInteger(run.pending) && run.pending >= 1 && run.pending <= 6))
    && Array.isArray(run.links) && run.links.length <= 98 && run.links.every(validLink) && validChallenge(run);
}

export function migrateSave(raw: string | null): Run | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed.schemaVersion !== 1 || parsed.checksum !== checksum(JSON.stringify(parsed.run))) return null;
    return validRun(parsed.run) ? parsed.run : null;
  } catch {
    return null;
  }
}

export function loadRun(storage?: Store): Run | null {
  try {
    const db = storage ?? localStorage;
    return migrateSave(db.getItem(current)) ?? migrateSave(db.getItem(temporary)) ?? migrateSave(db.getItem(backup));
  } catch {
    return null;
  }
}

export function saveRun(run:Run, storage?: Store): boolean {
  try {
    const db = storage ?? localStorage;
    const raw = JSON.stringify({schemaVersion:1,run,checksum:checksum(JSON.stringify(run))});
    if (!migrateSave(raw)) return false;
    const previous = db.getItem(current);
    db.setItem(temporary,raw);
    if (db.getItem(temporary) !== raw) return false;
    if (previous && migrateSave(previous)) db.setItem(backup,previous);
    db.setItem(current,raw);
    if (db.getItem(current) !== raw) return false;
    db.removeItem(temporary);
    return true;
  } catch {
    return false;
  }
}

export function clearRun(storage?: Store) {
  try {
    const db = storage ?? localStorage;
    for (const key of [current,temporary,backup]) db.removeItem(key);
  } catch {
    return;
  }
}
