import { describe, expect, it } from 'vitest'
import { resolveRoll } from '../src/core/chainResolver'
import type { Link } from '../src/core/board'
import { initial } from '../src/core/runState'

const ladder = (from: number, to: number): Link => ({ id: 'l' + from, kind: 'ladder', from, to, rate: 5 })
const snake = (from: number, to: number): Link => ({ id: 's' + from, kind: 'snake', from, to, mult: 1.5 })
const pair = [ladder(11, 34), snake(34, 11)]
const cycle = [ladder(11, 32), snake(32, 20), ladder(20, 45), snake(45, 25), snake(25, 11)]
const roll = (links: Link[], tile = 9, steps = [2]) => ({ links, tile, steps })

describe('walking and banking', () => {
  it('scores only tiles actually stepped on', () => {
    const result = resolveRoll(roll([], 2, [3]))
    expect(result).toMatchObject({ tile: 5, points: 9, mult: 1, score: 9, chain: 0 })
    expect(result.events.map(e => e.tile)).toEqual([3, 4, 5])
  })
  it('does not trigger links walked over', () => {
    expect(resolveRoll(roll([ladder(3, 21)], 1, [4]))).toMatchObject({ tile: 5, chain: 0, score: 12 })
  })
  it('clamps reverse movement at tile 1', () => {
    expect(resolveRoll(roll([], 3, [-6]))).toMatchObject({ tile: 1, score: 6 })
  })
  it('grants the Anvil fallback on tile 1', () => {
    expect(resolveRoll(roll([], 1, [0]))).toMatchObject({ tile: 1, score: 30, chain: 0 })
  })
  it('resolves current-tile links on an Anvil zero', () => {
    expect(resolveRoll(roll([ladder(11, 34)], 11, [0]))).toMatchObject({ tile: 34, points: 115, chain: 1 })
  })
  it.each([[100, 98, 56], [75, 74, 53], [64, 61, 59]])('ends at goal %i, ignoring excess steps and subsequent legs', (goal, tile, score) => {
    const result = resolveRoll({ ...roll([], tile, [6, -4]), goal })
    expect(result).toMatchObject({ tile: goal, score, finished: true })
    expect(result.events.filter(e => e.kind === 'goal')).toHaveLength(1)
  })
  it('resolves leg one before walking leg two on a split die', () => {
    const result = resolveRoll(roll([ladder(3, 21), snake(23, 9)], 1, [2, 2]))
    expect(result.events.map(e => e.tile)).toEqual([2, 3, 21, 22, 23, 9])
    expect(result).toMatchObject({ tile: 9, chain: 2, points: 102, mult: 1.5, score: 153 })
  })
  it('shares fatigue between split-die legs', () => {
    expect(resolveRoll(roll(pair, 9, [2, 0]))).toMatchObject({ chain: 4, tile: 11 })
  })
  it('floors the bank only after multiplication', () => {
    expect(resolveRoll(roll([snake(11, 3)], 10, [1]))).toMatchObject({ points: 3, mult: 1.5, score: 4 })
  })
  it.each([[2, 28, 286], [5, 38, 345]])('hits the Classic starter circuit on face %i', (face, tile, score) => {
    expect(resolveRoll(roll(initial('demo').links, 1, [face]))).toMatchObject({ tile, chain: 3, mult: 1.5, score })
  })
})

describe('link fatigue and Overdrive', () => {
  it('exhausts a two-piece cycle after four links without Overdrive', () => {
    const result = resolveRoll(roll(pair))
    expect(result).toMatchObject({ tile: 11, points: 236, mult: 2.25, chain: 4, score: 531 })
    expect(result.events.flatMap(e => e.linkId ? [e.linkId] : [])).toEqual(['l11', 's34', 'l11', 's34'])
    expect(result.events.some(e => e.kind === 'overdrive')).toBe(false)
  })
  it('restores both charges for the next roll without mutating board pieces', () => {
    const original = structuredClone(pair)
    const first = resolveRoll(roll(pair))
    expect(resolveRoll(roll(pair))).toEqual(first)
    expect(pair).toEqual(original)
  })
  it('enforces a custom per-piece charge budget', () => {
    expect(resolveRoll({ ...roll(pair), charges: 3 }).chain).toBe(6)
  })
  it('detonates exactly once at ten links', () => {
    const result = resolveRoll(roll(cycle))
    expect(result.chain).toBe(10)
    expect(result.mult).toBeCloseTo(2 * 1.5 ** 6)
    expect(result.events.filter(e => e.kind === 'overdrive')).toHaveLength(1)
  })
  it('never detonates below the threshold', () => {
    const result = resolveRoll({ ...roll(cycle), chainCap: 9 })
    expect(result.chain).toBe(9)
    expect(result.events.some(e => e.kind === 'overdrive')).toBe(false)
  })
  it('caps even a fully charged loop at twelve links', () => {
    const result = resolveRoll({ ...roll(cycle), charges: 8 })
    expect(result.chain).toBe(12)
    expect(result.events.filter(e => e.kind === 'overdrive')).toHaveLength(1)
  })
  it('respects an alternate threshold', () => {
    const result = resolveRoll({ ...roll(cycle), chainCap: 8, overdriveAt: 8 })
    expect(result.events.filter(e => e.kind === 'overdrive')).toHaveLength(1)
  })
  it('flips the ladder top into a scoring descent', () => {
    const result = resolveRoll({ ...roll([ladder(11, 34)], 32), boss: 'gravity' })
    expect(result).toMatchObject({ tile: 11, points: 121, chain: 1 })
  })
  it('does not use the former base during Gravity Flip', () => {
    expect(resolveRoll({ ...roll([ladder(11, 34)]), boss: 'gravity' }).chain).toBe(0)
  })
})

describe('special circuits', () => {
  it('doubles accumulated points once on a Coil even if its warp closes a loop', () => {
    const coil = { ...snake(11, 11), coil: true, mult: 1 }
    const result = resolveRoll(roll([coil, ladder(9, 11)]))
    expect(result).toMatchObject({ tile: 11, score: 22, chain: 2, mult: 1 })
    expect(result.events.filter(e => e.linkId === coil.id)).toHaveLength(1)
  })
  it('preserves normalized score beyond floating-point limits in a 20-link stress case', () => {
    const links = [ladder(11, 34), { ...snake(34, 11), mult: 1e35 }]
    const result = resolveRoll({ ...roll(links), charges: 10, chainCap: 20 })
    expect(result.chain).toBe(20)
    expect(result.scoreBig.exponent).toBe(353)
    expect(result.scoreBig.mantissa).toBeCloseTo(2.312)
    expect(Number.isFinite(result.mult)).toBe(true)
    expect(result.score).toBe(Number.MAX_VALUE)
  })
})
