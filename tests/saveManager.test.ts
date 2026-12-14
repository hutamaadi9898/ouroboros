import { describe, expect, it } from 'vitest'
import { clearRun, loadRun, migrateSave, saveRun } from '../src/core/saveManager'
import { initial, roll } from '../src/core/runState'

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
