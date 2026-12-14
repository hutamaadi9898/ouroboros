import { describe, expect, it } from 'vitest'
import { anteTable, catalog, validateCatalogs } from '../src/core/catalog'
import quotaCsv from '../src/data/ante_quotas.csv?raw'

describe('catalog integrity, not individual effect implementation', () => {
  it('accepts all bundled records, including procedural layouts and special pieces', () => {
    expect(() => validateCatalogs()).not.toThrow()
  })
  it('rejects duplicate piece identifiers', () => {
    const data = structuredClone(catalog)
    data.ladders[1].id = data.ladders[0].id
    expect(() => validateCatalogs(data)).toThrow()
  })
  it('rejects non-numeric, unknown named die faces', () => {
    const data = structuredClone(catalog)
    data.dice.find(die => die.id === 'die_mirror')!.faces[0] = 'UNKNOWN'
    expect(() => validateCatalogs(data)).toThrow()
  })
  it('rejects missing board references', () => {
    const data = structuredClone(catalog)
    data.boards[0].dice[0] = 'die_invalid'
    expect(() => validateCatalogs(data)).toThrow()
  })
  it('keeps the conflict table symmetric', () => {
    for (const boss of catalog.bosses) {
      for (const id of boss.conflict_ids) {
        expect(catalog.bosses.find(other => other.id === id)?.conflict_ids).toContain(boss.id)
      }
    }
  })
  it('distinguishes the twelve standard and four apex bosses', () => {
    expect(catalog.bosses.filter(b => b.tier === 'Standard')).toHaveLength(12)
    expect(catalog.bosses.filter(b => b.tier === 'Final Boss (Ante 8)')).toHaveLength(4)
  })
  it('keeps all shop rarity weights at 100 percent', () => {
    for (const row of quotaCsv.trim().split(/\r?\n/).slice(1)) {
      expect(row.split(',').slice(-4).map(Number).reduce((a, b) => a + b)).toBe(100)
    }
  })
  it('escalates from Classic to the last listed Endless quota', () => {
    expect(anteTable).toHaveLength(15)
    expect(anteTable[7][2]).toBe(1_800_000)
    expect(anteTable[14][2]).toBe(380_000_000_000_000)
    for (let i = 1; i < anteTable.length; i++) expect(anteTable[i][0]).toBeGreaterThan(anteTable[i - 1][2])
  })
})
