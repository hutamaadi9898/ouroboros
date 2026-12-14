import { describe, expect, it } from 'vitest'
import { placement, shiftSnakes, type Link } from '../src/core/board'
import { resolveRoll, type RollInput } from '../src/core/chainResolver'
import { initial, roll, commit, goalTile, previewOdds, activeBoss } from '../src/core/runState'

const ladder = (from: number, to: number): Link => ({ id: 'l' + from, kind: 'ladder', from, to, rate: 5 })
const snake = (from: number, to: number): Link => ({ id: 's' + from, kind: 'snake', from, to, mult: 1.5 })
const split = { ...ladder(11, 31), toAlt: 33 }
const fire = (links: Link[], overrides: Partial<RollInput> = {}) => resolveRoll({ tile: 9, steps: [2], links, ...overrides })

describe('tile priorities', () => {
  it('interrupts movement on the first armed brake and resolves the link there', () => {
    const result = fire([ladder(10, 19)], { brakes: [10, 11], steps: [6] })
    expect(result).toMatchObject({ tile: 19, chain: 1, points: 48 })
  })
  it('cannot spring or warp off a goal', () => {
    expect(fire([], { goal: 11, brakes: [11], springs: [11], warps: { 11: 6 } })).toMatchObject({ tile: 11, finished: true, score: 56 })
  })
  it('gives an outgoing trigger priority over spring, magnet and warp', () => {
    const result = fire([ladder(11, 21), { ...ladder(12, 33), magnet: true }], { springs: [11], warps: { 11: 66 } })
    expect(result.events.map(e => e.kind)).toEqual(['walk', 'walk', 'ladder'])
    expect(result.tile).toBe(21)
  })
  it('fires a spring before an adjacent magnet and resolves its landing', () => {
    const result = fire([{ ...ladder(12, 40), magnet: true }, ladder(14, 27)], { springs: [11] })
    expect(result).toMatchObject({ tile: 27, chain: 1, score: 71 })
    expect(result.events.map(e => e.kind)).toEqual(['walk', 'walk', 'spring', 'ladder'])
  })
  it('prefers Magnet Rail to a higher-index Hypno Basilisk', () => {
    const result = fire([{ ...snake(12, 3), magnet: true }, { ...ladder(10, 40), magnet: true }])
    expect(result).toMatchObject({ tile: 40, chain: 1 })
  })
  it('prefers the higher tile for equal magnets regardless of input order', () => {
    const links = [ladder(10, 41), ladder(12, 43)].map(link => ({ ...link, magnet: true }))
    expect(fire(links).tile).toBe(43)
    expect(fire(links.reverse()).tile).toBe(43)
  })
  it('prefers the higher tile for equal Basilisks', () => {
    const result = fire([snake(10, 2), snake(12, 4)].map(link => ({ ...link, magnet: true })))
    expect(result).toMatchObject({ tile: 4, mult: 1.5 })
  })
  it('uses one warp without spending link charges, then resolves the destination', () => {
    const result = fire([ladder(22, 33)], { warps: { 11: 22, 22: 11, 33: 11 } })
    expect(result).toMatchObject({ tile: 33, chain: 1, points: 61 })
    expect(result.events.filter(e => e.kind === 'warp')).toHaveLength(1)
  })
  it('never re-enters a two-way warp within a roll', () => {
    expect(fire([], { warps: { 11: 22, 22: 11 } })).toMatchObject({ tile: 22, chain: 0 })
  })
  it('rejects fractional walk targets instead of stepping indefinitely', () => {
    expect(() => fire([], { steps: [.5] })).toThrow()
  })
})

describe('split choice and boss interactions', () => {
  it('pauses before consuming a split charge or banking any score', () => {
    expect(fire([split])).toMatchObject({ tile: 11, chain: 0, score: 0, choice: { id: split.id, options: [31, 33] } })
    expect(fire([split], { choices: [32] }).choice).toBeDefined()
  })
  it.each([31, 33])('resolves a valid choice of tile %i', tile => {
    expect(fire([split], { choices: [tile] })).toMatchObject({ tile, points: 6 + (tile - 11) * 5, chain: 1 })
  })
  it.each([31, 33])('treats inverted split top %i as a descent without a prompt', top => {
    const result = fire([split], { tile: top - 2, boss: 'gravity' })
    expect(result).toMatchObject({ tile: 11, chain: 1, points: (top - 11) * 5 + 6 })
    expect(result.choice).toBeUndefined()
  })
  it('rejects an overlapping, reversed, or goal-tile alternate exit', () => {
    for (const toAlt of [31, 7, 100]) expect(placement({ ...split, toAlt }, [], 100)).toBeTruthy()
  })
  it('retains the upward direction on a warded base during Gravity Flip', () => {
    const links = [ladder(11, 31), ladder(14, 24)]
    expect(fire(links, { boss: 'gravity', wards: [11] }).tile).toBe(31)
    expect(fire(links, { boss: 'gravity', wards: [11], tile: 22 }).tile).toBe(14)
  })
  it('bypasses freeze on a warded link only', () => {
    const link = { ...ladder(11, 31), frozen: true }
    expect(fire([link]).tile).toBe(11)
    expect(fire([link], { wards: [11] }).tile).toBe(31)
  })
  it('caps Dampener at six links and suppresses Overdrive without weakening standard snakes', () => {
    const result = fire([ladder(11, 31), snake(31, 11)], { boss: 'dampener', charges: 6, overdriveAt: 4, wards: [11, 31] })
    expect(result).toMatchObject({ chain: 6, mult: 1.5 ** 3 })
    expect(result.events.some(e => e.kind === 'overdrive')).toBe(false)
  })
  it('shifts higher heads first without mutating the original board', () => {
    const links = [snake(21, 9), snake(22, 10)]
    expect(shiftSnakes(links).map(l => [l.from, l.to])).toEqual([[22, 10], [23, 11]])
    expect(links.map(l => l.from)).toEqual([21, 22])
  })
  it('does not shift a head into the goal or an occupied anchor', () => {
    const links = [snake(99, 80), snake(31, 17), ladder(32, 51)]
    expect(shiftSnakes(links)).toEqual(links)
  })
  it('does not shift a tail into an occupied anchor', () => {
    const links = [snake(31, 10), ladder(11, 22)]
    expect(shiftSnakes(links)).toEqual(links)
  })
  it('keeps a warded head and tail in place', () => {
    const links = [snake(31, 10)]
    expect(shiftSnakes(links, [31])).toEqual(links)
  })
})

describe('playable boss rounds', () => {
  it('uses the short goal only on its boss stage', () => {
    const state = initial('boss')
    expect([0, 1, 2, 3].map(stage => goalTile({ ...state, stage }))).toEqual([100, 100, 75, 100])
    expect(commit({ ...state, stage: 2, tile: 74, pending: 4, total: 448 }, 0)!.next).toMatchObject({ phase: 'shop', tile: 75, rolls: 0 })
  })
  it('clamps a Lead Cup face after applying the penalty', () => {
    for (let i = 0; i < 64; i++) {
      const state = initial(String(i))
      expect(roll({ ...state, stage: 5 }).pending).toBe(Math.max(1, roll(state).pending! - 1))
    }
  })
  it('The Mire halves empty landing scores but leaves a direct link intact', () => {
    expect(fire([], { boss: 'mire' })).toMatchObject({ score: 3, mire: true })
    expect(fire([ladder(11, 31)], { boss: 'mire' })).toMatchObject({ score: 106, mire: false })
  })
  it('Dampener is the third boss and prevents a ten-link circuit from detonating', () => {
    const links = [ladder(11, 32), snake(32, 20), ladder(20, 45), snake(45, 25), snake(25, 11)]
    const state = { ...initial('dampener'), tile: 9, pending: 2, stage: 8, links }
    expect(activeBoss(state).id).toBe('boss_chain_dampener')
    const outcome = commit(state, 0)!
    expect(outcome.result.chain).toBe(6)
    expect(outcome.result.events.some(e => e.kind === 'overdrive')).toBe(false)
    expect(outcome.next.nudges).toBe(2)
    expect(commit({ ...state, stage: 7 }, 0)!.result.chain).toBe(10)
  })
  it('ends the third ante after clearing its boss', () => {
    expect(commit({ ...initial('last'), pending: 2, total: 4750, rolls: 1, stage: 8 }, 0)!.next.phase).toBe('won')
  })
})

describe('reachable chain odds', () => {
  it('reports six equal faces on an untouched board without advancing the RNG', () => {
    const state = initial('odds')
    const preview = previewOdds(state)
    expect(preview.map(p => p.face)).toEqual([1, 2, 3, 4, 5, 6])
    expect(preview.every(p => p.probability === 1 / 6)).toBe(true)
    expect(preview[1]).toMatchObject({ landing: 3, result: { tile: 28, chain: 3, score: 286 } })
    expect(state).toEqual(initial('odds'))
  })
  it('groups repeated Lead Cup faces at the correct probability', () => {
    const preview = previewOdds({ ...initial('lead'), stage: 5 })
    expect(preview.map(p => p.face)).toEqual([1, 2, 3, 4, 5])
    expect(preview[0].probability).toBeCloseTo(2 / 6)
    expect(preview.reduce((sum, p) => sum + p.probability, 0)).toBeCloseTo(1)
  })
  it('keeps a pending face certain and truncates the landing at the active goal', () => {
    const state = { ...initial('short'), stage: 2, tile: 74, pending: 6 }
    expect(previewOdds(state)).toEqual([{ face: 6, probability: 1, landing: 75, result: commit(state, 0)!.result }])
  })
  it('does not show actionable odds between rounds', () => {
    expect(previewOdds({ ...initial('shop'), phase: 'shop' })).toEqual([])
    expect(previewOdds({ ...initial('end'), rolls: 0 })).toEqual([])
  })
})
