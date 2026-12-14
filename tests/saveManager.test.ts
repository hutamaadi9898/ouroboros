import legacy from './legacyRun.json'
import { describe, expect, it } from 'vitest'
import { clearRun, loadRun, migrateSave, saveRun } from '../src/core/saveManager'
import { advance, buy, commit, initial, roll, equipDie, type Run } from '../src/core/runState'

function memoryStore() {
  const db = new Map<string, string>()
  return {
    getItem: (key: string) => db.get(key) ?? null,
    setItem: (key: string, value: string) => { db.set(key, value) },
    removeItem: (key: string) => { db.delete(key) }
  }
}
const current = 'ouroboros_save_v1'
const backup = 'ouroboros_save_backup'
const temporary = 'ouroboros_save_tmp'

describe('versioned run persistence', () => {
  it('restores a pending roll and removes the temporary record', () => {
    const db = memoryStore()
    const state = roll(initial('wait'))
    expect(saveRun(state, db)).toBe(true)
    expect(loadRun(db)).toEqual(state)
    expect(db.getItem(temporary)).toBeNull()
  })
  it('recovers the previous run from backup after a corrupted write', () => {
    const db = memoryStore()
    const before = initial('valid')
    saveRun(before, db)
    saveRun(roll(before), db)
    db.setItem(current, '{')
    expect(loadRun(db)).toEqual(before)
  })
  it('recovers a complete temporary save if no current copy exists', () => {
    const db = memoryStore()
    const state = initial('rescue')
    saveRun(state, db)
    db.setItem(temporary, db.getItem(current)!)
    db.removeItem(current)
    expect(loadRun(db)).toEqual(state)
  })
  it('detects silent JSON changes through the checksum', () => {
    const db = memoryStore()
    saveRun(initial('checksum'), db)
    const parsed = JSON.parse(db.getItem(current)!)
    parsed.run.gold += 500
    expect(migrateSave(JSON.stringify(parsed))).toBeNull()
  })
  it('rejects unknown schema versions', () => {
    const db = memoryStore()
    saveRun(initial('unsupported'), db)
    const parsed = JSON.parse(db.getItem(current)!)
    parsed.schemaVersion = 99
    expect(migrateSave(JSON.stringify(parsed))).toBeNull()
  })
  it('keeps the valid prior save if storage runs out of space', () => {
    const db = memoryStore()
    const before = initial('quota')
    saveRun(before, db)
    const full = { ...db, setItem: () => { throw new Error('Storage full') } }
    expect(saveRun(roll(before), full)).toBe(false)
    expect(loadRun(db)).toEqual(before)
  })
  it('rejects invalid boards and out-of-range run state before replacing the save', () => {
    const db = memoryStore()
    const state = initial('guard')
    saveRun(state, db)
    expect(saveRun({ ...state, tile: 101 }, db)).toBe(false)
    expect(saveRun({ ...state, links: [...state.links, state.links[0]] }, db)).toBe(false)
    expect(loadRun(db)).toEqual(state)
  })
  it('clears all save slots without deleting unrelated keys', () => {
    const db = memoryStore()
    db.setItem('preference', 'on')
    for (const key of [current, backup, temporary]) db.setItem(key, 'old')
    clearRun(db)
    for (const key of [current, backup, temporary]) expect(db.getItem(key)).toBeNull()
    expect(db.getItem('preference')).toBe('on')
  })
})

describe('starting board compatibility', () => {
  it('resumes a checksummed pre-board-selection v1 fixture on Classic', () => {
    const db = memoryStore()
    db.setItem(current, JSON.stringify(legacy))
    const state = loadRun(db)!
    expect(state.seed).toBe('before-boards')
    expect(state.boardId ?? 'brd_classic').toBe('brd_classic')
    const outcome = commit(state, 0)!
    expect(outcome.next).toMatchObject({ tile: 28, total: 286, rolls: 5, draws: 1 })
    expect(roll(outcome.next).pending).toBe(roll({ ...initial('before-boards'), draws: 1 }).pending)
    expect(saveRun(outcome.next, db)).toBe(true)
    expect(loadRun(db)).toEqual(outcome.next)
  })
  it('persists the Pit layout, a shop purchase, and its next pending roll', () => {
    const db = memoryStore()
    const shop: Run = { ...initial('pit-save', 'brd_vipers'), phase: 'shop', gold: 5, rolls: 0, total: 300 }
    const built = buy(shop, 'ladder', 10, 32).next!
    const pending = roll(advance(built))
    expect(saveRun(pending, db)).toBe(true)
    const restored = loadRun(db)!
    expect(restored).toEqual(pending)
    expect(restored).toMatchObject({ boardId: 'brd_vipers', gold: 1, stage: 1, draws: 1 })
    expect(commit(restored, 0)).toEqual(commit(pending, 0))
  })
  it('does not replace a playable save with an unsupported board', () => {
    const db = memoryStore()
    const before = initial('still-playable')
    expect(saveRun(before, db)).toBe(true)
    expect(saveRun({ ...before, boardId: 'not-a-board' } as unknown as Run, db)).toBe(false)
    expect(loadRun(db)).toEqual(before)
  })
  it('recovers a Pit backup if the newer Classic record is damaged', () => {
    const db = memoryStore()
    const pit = initial('recovery', 'brd_vipers')
    expect(saveRun(pit, db)).toBe(true)
    expect(saveRun(initial('classic'), db)).toBe(true)
    db.setItem(current, 'broken')
    expect(loadRun(db)).toEqual(pit)
  })
})

describe('dice persistence', () => {
  it('round-trips a pending loaded die without re-drawing', () => {
    const db = memoryStore()
    const state = roll(equipDie(initial('save-dice', 'brd_vipers'), 'die_evens'))
    expect(saveRun(state, db)).toBe(true)
    const next = loadRun(db)!
    expect(next).toEqual(state)
    expect(roll(next)).toEqual(state)
  })
  it('rejects missing starter dice, duplicates, unknown dice and unowned selections', () => {
    const db = memoryStore()
    const state = initial('guard-dice')
    expect(saveRun(state, db)).toBe(true)
    for (const bag of [[], ['die_evens'], ['die_standard', 'die_standard'], ['die_standard', 'unknown']]) {
      expect(saveRun({ ...state, bag } as Run, db)).toBe(false)
    }
    expect(saveRun({ ...state, dieId: 'die_odds' }, db)).toBe(false)
    expect(loadRun(db)).toEqual(state)
  })
})
