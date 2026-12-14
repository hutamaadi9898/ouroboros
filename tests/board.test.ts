import { describe, expect, it } from 'vitest'
import { coordinates, placement, type Link } from '../src/core/board'
import { seeded, type Stream } from '../src/core/rng'

describe('board geometry', () => {
  for (const size of [8, 10] as const) {
    it(`maps every tile of the ${size} by ${size} board to exactly one cell`, () => {
      const cells = new Set<string>()
      for (let tile = 1; tile <= size ** 2; tile++) {
        const { row, col } = coordinates(tile, size)
        expect(row).toBeGreaterThanOrEqual(0)
        expect(col).toBeGreaterThanOrEqual(0)
        expect(row).toBeLessThan(size)
        expect(col).toBeLessThan(size)
        cells.add(`${row},${col}`)
      }
      expect(cells.size).toBe(size ** 2)
    })
    it(`zig-zags without jumps across the ${size} by ${size} board`, () => {
      expect(coordinates(1, size)).toEqual({ row: size - 1, col: 0 })
      expect(coordinates(size ** 2, size)).toEqual({ row: 0, col: 0 })
      for (let tile = 1; tile < size ** 2; tile++) {
        const a = coordinates(tile, size)
        const b = coordinates(tile + 1, size)
        expect(Math.abs(a.row - b.row) + Math.abs(a.col - b.col)).toBe(1)
      }
    })
  }
})

const piece: Link = { id: 'new', kind: 'ladder', from: 10, to: 26, min: 8, max: 30 }
const anchor: Link = { id: 'original', kind: 'ladder', from: 3, to: 21 }
describe('placement', () => {
  it.each([
    [1, 18], [2, 100], [0, 24], [12.5, 28], [8, 18.25], [6, NaN], [Infinity, 10],
    [21, 12], [10, 10], [10, 17], [10, 41]
  ])('rejects a ladder from %s to %s', (from, to) => {
    expect(placement({ ...piece, from, to }, [], 100)).toBeTruthy()
  })
  it('reserves a shortened board goal and all tiles beyond it', () => {
    expect(placement({ ...piece, from: 60, to: 75 }, [], 75)).toBeTruthy()
    expect(placement({ ...piece, from: 60, to: 76 }, [], 75)).toBeTruthy()
  })
  it('rejects a second outgoing link even of the opposite kind', () => {
    expect(placement({ ...piece, from: 21, to: 36 }, [{ ...anchor, kind: 'snake', from: 21, to: 3 }], 100)).toBeTruthy()
  })
  it('rejects duplicate instance identifiers', () => {
    expect(placement({ ...piece, id: anchor.id }, [anchor], 100)).toBeTruthy()
  })
  it('allows a common destination', () => {
    expect(placement({ ...piece, to: 21 }, [anchor], 100)).toBeNull()
  })
  it('allows an exit to trigger another piece', () => {
    expect(placement({ ...piece, kind: 'snake', from: 21, to: 9 }, [anchor], 100)).toBeNull()
  })
  it.each([8, 30])('allows the exact span boundary %i in both directions', span => {
    expect(placement({ ...piece, to: 10 + span }, [], 100)).toBeNull()
    expect(placement({ ...piece, kind: 'snake', from: 10 + span, to: 10 }, [], 100)).toBeNull()
  })
  it('rejects a snake pointing up', () => {
    expect(placement({ ...piece, kind: 'snake' }, [], 100)).toBeTruthy()
  })
})

describe('seeded streams', () => {
  it('reproduces every draw after reinitializing a stream', () => {
    const draw = () => Array.from({ length: 64 }, seeded('2026-12-14', 'dice'))
    expect(draw()).toEqual(draw())
  })
  it('does not reuse the same sequence across channels', () => {
    const channels: Stream[] = ['dice', 'shop', 'boss', 'events']
    expect(new Set(channels.map(c => seeded('same', c)())).size).toBe(channels.length)
  })
  it('isolates dice from repeated shop rerolls', () => {
    const dice = seeded('seed', 'dice')
    const shop = seeded('seed', 'shop')
    const reference = seeded('seed', 'dice')
    for (let i = 0; i < 60; i++) {
      for (let j = 0; j < i; j++) shop()
      expect(dice()).toBe(reference())
    }
  })
  it('produces finite values in the half-open unit interval', () => {
    const rng = seeded('🐍', 'events')
    for (let i = 0; i < 5000; i++) {
      const value = rng()
      if (!(value >= 0 && value < 1)) throw new Error('Out-of-range draw')
    }
  })
})

it('permits a zero-span snake only for a single-tile Coil', () => {
  const coil: Link = { id: 'coil', kind: 'snake', from: 13, to: 13, coil: true }
  expect(placement(coil, [], 100)).toBeNull()
  expect(placement({ ...coil, to: 9 }, [], 100)).toBeTruthy()
  expect(placement({ ...coil, kind: 'ladder' }, [], 100)).toBeTruthy()
  expect(placement({ ...coil, coil: false, min: 0 }, [], 100)).toBeTruthy()
})
