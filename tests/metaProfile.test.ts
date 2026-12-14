import { describe, it, expect } from 'vitest'
import { readMeta, recordProgress } from '../src/core/metaProfile'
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
