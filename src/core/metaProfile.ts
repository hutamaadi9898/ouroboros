import type { BoardId, CoilRank, Run } from './runState';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const current = 'ouroboros_meta_v1';
const backup = 'ouroboros_meta_backup';
const titles = ['First circuit', 'Overdrive', 'Five figures', 'Full charge', 'Crown of coils', 'Venom master', 'Double crown', 'Snake charmer', 'Bronze crown', 'Circuit architect'] as const;
type Achievement = typeof titles[number];

export type MetaProfile = {
  schemaVersion: 1;
  totalRunsCompleted: number;
  wins: number;
  bestScore: number;
  bestChain: number;
  clearedBoards: BoardId[];
  achievements: Achievement[];
  completedSessionIds: string[];
};

export const unlockedCoil = (profile:Pick<MetaProfile,'wins'>):CoilRank => profile.wins > 0 ? 2 : 1;

function emptyProfile(): MetaProfile {
  return {schemaVersion:1,totalRunsCompleted:0,wins:0,bestScore:0,bestChain:0,clearedBoards:[],achievements:[],completedSessionIds:[]};
}

function validId(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 256 && value.trim() !== '';
}

function natural(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function unique<T>(items: T[], accept: (value: T) => boolean) {
  return Array.isArray(items) && items.every(accept) && new Set(items).size === items.length;
}

function parse(raw: string | null): MetaProfile | null {
  if (!raw) return null;
  try {
    const p: MetaProfile = JSON.parse(raw);
    if (p.schemaVersion !== 1 || ![p.totalRunsCompleted,p.wins,p.bestScore,p.bestChain].every(natural)) return null;
    if (!unique(p.achievements,a => titles.includes(a)) || !unique(p.completedSessionIds,validId)) return null;
    if (!unique(p.clearedBoards,b => b === 'brd_classic' || b === 'brd_vipers')) return null;
    if (p.wins > p.totalRunsCompleted || p.totalRunsCompleted !== p.completedSessionIds.length || p.clearedBoards.length > p.wins) return null;
    return p;
  } catch {
    return null;
  }
}

export function readMeta(storage?: Store): MetaProfile {
  try {
    const db = storage ?? localStorage;
    return parse(db.getItem(current)) ?? parse(db.getItem(backup)) ?? emptyProfile();
  } catch {
    return emptyProfile();
  }
}

export function recordProgress(sessionId: string, run: Run, rollScore = 0, storage?: Store): MetaProfile {
  const profile = readMeta(storage);
  if (!validId(sessionId) || !natural(rollScore) || !natural(run.maxChain) || profile.completedSessionIds.includes(sessionId)) return profile;
  const achievements = new Set(profile.achievements);
  if (run.maxChain >= 3) achievements.add('First circuit');
  if (run.maxChain >= 10) achievements.add('Overdrive');
  if (run.maxChain >= 12) achievements.add('Full charge');
  if (rollScore >= 10000) achievements.add('Five figures');
  const won = run.phase === 'won';
  const finished = won || run.phase === 'lost';
  const board = run.boardId ?? 'brd_classic';
  const clearedBoards = new Set(profile.clearedBoards);
  if (won) {
    clearedBoards.add(board);
    achievements.add('Crown of coils');
    if (run.coilRank === 2) achievements.add('Bronze crown');
    if (run.coilRank === 2 && run.singleLink) achievements.add('Circuit architect');
    if (board === 'brd_vipers') achievements.add('Venom master');
    if (clearedBoards.size === 2) achievements.add('Double crown');
    if (!run.links.some(l => l.kind === 'snake' && l.id.startsWith('bought-'))) achievements.add('Snake charmer');
  }
  const next: MetaProfile = {
    schemaVersion:1,
    totalRunsCompleted:profile.totalRunsCompleted + Number(finished),
    wins:profile.wins + Number(won),
    bestScore:Math.max(profile.bestScore,rollScore),
    bestChain:Math.max(profile.bestChain,run.maxChain),
    clearedBoards:[...clearedBoards],
    achievements:titles.filter(t => achievements.has(t)),
    completedSessionIds:finished ? [...profile.completedSessionIds,sessionId] : profile.completedSessionIds
  };
  const raw = JSON.stringify(next);
  if (raw === JSON.stringify(profile)) return profile;
  try {
    const db = storage ?? localStorage;
    db.setItem(current,raw);
    if (db.getItem(current) === raw) db.setItem(backup,raw);
  } catch {
    return next;
  }
  return next;
}
