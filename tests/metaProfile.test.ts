import { describe, it, expect } from 'vitest'
import { readMeta, recordProgress, unlockedCoil } from '../src/core/metaProfile'
import { buy, initial, type Run } from '../src/core/runState'

function store() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) }
  }
}

const winner: Run = { ...initial('same'), maxChain: 10, phase: 'won', rolls: 0, stage: 8, total: 6000 }
const lost: Run = { ...initial('same', 'brd_vipers'), phase: 'lost', rolls: 0, total: 34 }

describe('local meta progression', () => {
  it('keeps Bronze locked after a loss, then unlocks it on either board without awarding its crown', () => {
    for (const boardId of ['brd_classic', 'brd_vipers'] as const) {
      const db = store()
      expect(unlockedCoil(readMeta(db))).toBe(1)
      expect(unlockedCoil(recordProgress('lost', lost, 0, db))).toBe(1)
      const profile = recordProgress('won', { ...winner, boardId }, 0, db)
      expect(unlockedCoil(readMeta(db))).toBe(2)
      expect(profile.achievements).not.toContain('Bronze crown')
    }
  })
  it('honors pre-Coil v1 wins without migrating or dropping any old achievement', () => {
    const db = store()
    const legacy = {
      schemaVersion: 1, totalRunsCompleted: 2, wins: 2, bestScore: 17000, bestChain: 12,
      clearedBoards: ['brd_classic', 'brd_vipers'], completedSessionIds: ['one', 'two'],
      achievements: ['First circuit', 'Overdrive', 'Five figures', 'Full charge', 'Crown of coils', 'Venom master', 'Double crown', 'Snake charmer']
    }
    db.setItem('ouroboros_meta_v1', JSON.stringify(legacy))
    expect(readMeta(db)).toEqual(legacy)
    expect(unlockedCoil(readMeta(db))).toBe(2)
    expect(db.getItem('ouroboros_meta_v1')).toBe(JSON.stringify(legacy))
    expect(recordProgress('bronze', { ...winner, coilRank: 2 }, 0, db).achievements).toEqual([...legacy.achievements, 'Bronze crown'])
  })
  it('awards a persistent Bronze crown only for a Bronze win and deduplicates replayed session IDs', () => {
    const db = store()
    recordProgress('copper', winner, 0, db)
    recordProgress('attempt', { ...lost, coilRank: 2 }, 0, db)
    expect(readMeta(db).achievements).not.toContain('Bronze crown')
    const bronze: Run = { ...winner, coilRank: 2 }
    const earned = recordProgress('bronze', bronze, 0, db)
    expect(recordProgress('bronze', bronze, 0, db)).toEqual(earned)
    expect(recordProgress('repeat', bronze, 0, db).wins).toBe(3)
    db.setItem('ouroboros_meta_v1', '{')
    const restored = readMeta(db)
    expect(restored.achievements.filter(a => a === 'Bronze crown')).toHaveLength(1)
    expect(restored.totalRunsCompleted).toBe(4)
    expect(unlockedCoil(restored)).toBe(2)
  })
  it('records the best individual bank and chain before a run ends, without counting a completion', () => {
    const db = store()
    recordProgress('playing', { ...initial('open'), total: 9000, maxChain: 3 }, 820, db)
    const profile = recordProgress('playing', { ...initial('open'), total: 9300, maxChain: 3 }, 300, db)
    expect(profile).toMatchObject({ totalRunsCompleted: 0, wins: 0, bestScore: 820, bestChain: 3, achievements: ['First circuit'] })
    expect(readMeta(db)).toEqual(profile)
  })
  it.each([winner, lost])('deduplicates a repeated terminal $phase session', state => {
    const db = store()
    const first = recordProgress('session', state, 12, db)
    expect(recordProgress('session', state, 12, db)).toEqual(first)
    expect(readMeta(db).totalRunsCompleted).toBe(1)
  })
  it('counts separate attempts at the same seed but never awards a loss as a board clear', () => {
    const db = store()
    recordProgress('first', lost, 15, db)
    const profile = recordProgress('second', winner, 5100, db)
    expect(profile).toMatchObject({ totalRunsCompleted: 2, wins: 1, bestScore: 5100, clearedBoards: ['brd_classic'] })
  })
  it('unlocks both crowns and the Pit reward without duplicate achievements', () => {
    const db = store()
    recordProgress('classic', winner, 10000, db)
    const profile = recordProgress('vipers', { ...winner, boardId: 'brd_vipers', maxChain: 12 }, 7000, db)
    expect(profile.bestScore).toBe(10000)
    expect(profile.clearedBoards).toEqual(['brd_classic', 'brd_vipers'])
    expect(profile.achievements).toEqual(expect.arrayContaining(['Double crown', 'Venom master', 'Five figures', 'Overdrive', 'Full charge']))
    expect(new Set(profile.achievements).size).toBe(profile.achievements.length)
  })
  it('does not award Snake charmer on a winning run with a purchased snake', () => {
    const db = store()
    const shop: Run = { ...initial('same'), phase: 'shop', gold: 5, rolls: 0 }
    const links = buy(shop, 'snake', 28, 9).next!.links
    const profile = recordProgress('bought', { ...winner, links }, 55, db)
    expect(profile.achievements).not.toContain('Snake charmer')
    expect(recordProgress('natural', winner, 50, db).achievements).toContain('Snake charmer')
  })
  it('falls back to backup after syntax errors or semantically impossible records', () => {
    const db = store()
    const profile = recordProgress('done', winner, 5300, db)
    db.setItem('ouroboros_meta_v1', '{')
    expect(readMeta(db)).toEqual(profile)
    db.setItem('ouroboros_meta_v1', JSON.stringify({ ...profile, wins: 999 }))
    expect(readMeta(db)).toEqual(profile)
  })
  it('declines empty session IDs and corrupt scores without changing progress', () => {
    const db = store()
    const profile = readMeta(db)
    expect(recordProgress(' ', winner, 400, db)).toEqual(profile)
    expect(recordProgress('bad', winner, NaN, db)).toEqual(profile)
    expect(readMeta(db)).toEqual(profile)
  })
})
