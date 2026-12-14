import { describe, expect, it } from 'vitest'
import { advance, buy, commit, initial, quota, reward, roll, type Run } from '../src/core/runState'

const start = (overrides: Partial<Run> = {}): Run => ({ ...initial('garden'), ...overrides })

describe('roll lifecycle', () => {
  it('creates isolated runs with independent link instances', () => {
    const a = start()
    const b = start()
    expect(a.links).toHaveLength(9)
    expect(a.links[0]).not.toBe(b.links[0])
    expect(a).toMatchObject({ tile: 1, rolls: 6, nudges: 2, total: 0, phase: 'board', pending: null })
  })
  it('does not consume a roll until the nudge prompt is committed', () => {
    const state = roll(start())
    expect(state).toMatchObject({ draws: 1, rolls: 6, total: 0, tile: 1, nudges: 2 })
    expect(state.pending).toBeGreaterThanOrEqual(1)
    expect(state.pending).toBeLessThanOrEqual(6)
    expect(roll(state)).toEqual(state)
  })
  it('cannot commit twice without rolling again', () => {
    const outcome = commit(roll(start()), 0)!
    expect(outcome.next).toMatchObject({ rolls: 5, nudges: 2, pending: null })
    expect(commit(outcome.next, 0)).toBeNull()
  })
  it('does not reroll a die after a JSON round trip', () => {
    const next = commit(roll(start()), 0)!.next
    const loaded = JSON.parse(JSON.stringify(next)) as Run
    expect(roll(loaded)).toEqual(roll(next))
  })
  it('spends one nudge to enter the three-link starter circuit', () => {
    const before = start({ pending: 1 })
    const outcome = commit(before, 1)!
    expect(outcome.next).toMatchObject({ tile: 28, rolls: 5, nudges: 1, total: 286, maxChain: 3 })
    expect(before).toEqual(start({ pending: 1 }))
  })
  it('allows minus one and blocks nudging after both uses', () => {
    const result = commit(start({ pending: 3, nudges: 1 }), -1)!
    expect(result.next).toMatchObject({ tile: 28, nudges: 0 })
    expect(commit({ ...result.next, pending: 3 }, 1)).toBeNull()
    expect(commit({ ...result.next, pending: 3 }, -1)).toBeNull()
  })
  it('rejects a nudge beyond either Standard Die bound', () => {
    expect(commit(start({ pending: 1 }), -1)).toBeNull()
    expect(commit(start({ pending: 6 }), 1)).toBeNull()
  })
  it('banks rolls independently and preserves the record chain', () => {
    const first = commit(start({ pending: 2 }), 0)!
    const second = commit({ ...first.next, tile: 1, pending: 2 }, 0)!
    expect(second.next.total).toBe(first.result.score * 2)
    expect(second.result.mult).toBe(first.result.mult)
    const third = commit({ ...second.next, pending: 1 }, 0)!
    expect(third.result.mult).toBe(1)
    expect(third.next.maxChain).toBe(3)
  })
  it('plays out the remaining rolls after meeting quota', () => {
    expect(commit(start({ pending: 5 }), 0)!.next).toMatchObject({ phase: 'board', total: 345, rolls: 5 })
  })
  it('reaching the goal can still lose the round', () => {
    expect(commit(start({ tile: 99, pending: 4 }), 0)!.next).toMatchObject({ phase: 'lost', rolls: 0, total: 53 })
  })
  it('clears on exactly the target and awards the base payout', () => {
    expect(commit(start({ pending: 1, rolls: 1, total: 217 }), 0)!.next).toMatchObject({ phase: 'shop', total: 220, gold: 5 })
  })
  it('fails one point short', () => {
    expect(commit(start({ pending: 1, rolls: 1, total: 216 }), 0)!.next).toMatchObject({ phase: 'lost', total: 219, gold: 0 })
  })
  it.each(['lost', 'won', 'shop'] as const)('blocks roll and commit in phase %s', phase => {
    const state = start({ phase })
    expect(roll(state)).toEqual(state)
    expect(commit({ ...state, pending: 2 }, 0)).toBeNull()
  })
  it('does not advance a lost run', () => {
    const state = start({ phase: 'lost' })
    expect(advance(state)).toEqual(state)
  })
})

describe('quota, economy and construction', () => {
  const shop = start({ phase: 'shop', gold: 8, rolls: 0, nudges: 0, total: 500, maxChain: 4, draws: 6 })
  it('loads the first three antes in blind order', () => {
    expect(Array.from({ length: 9 }, (_, stage) => quota(start({ stage })))).toEqual([220, 340, 500, 700, 1050, 1500, 2200, 3300, 4800])
  })
  it.each([[0, 5], [1, 6], [2, 7], [3, 6]])('pays the blind bonus at stage %i', (stage, payout) => {
    const s = start({ stage })
    expect(reward({ ...s, total: quota(s) })).toBe(payout)
  })
  it.each([[4, 0], [5, 1], [24, 4], [25, 5], [1000, 5]])('adds capped interest on %ig', (gold, interest) => {
    expect(reward(start({ total: 220, gold }))).toBe(5 + interest)
  })
  it.each([[439, 0], [440, 1], [1099, 1], [1100, 2], [11000, 2]])('pays discrete overkill tiers for %i points', (total, bonus) => {
    expect(reward(start({ total }))).toBe(5 + bonus)
  })
  it('buys a valid link only once and does not mutate the shop snapshot', () => {
    const next = buy(shop, 'snake', 28, 9).next!
    expect(next.gold).toBe(4)
    expect(next.links.at(-1)).toMatchObject({ kind: 'snake', from: 28, to: 9 })
    expect(buy(next, 'snake', 28, 9).error).toBeTruthy()
    expect(shop.gold).toBe(8)
    expect(shop.links).toHaveLength(9)
  })
  it('blocks purchases outside the shop', () => {
    expect(buy(start({ gold: 12 }), 'ladder', 2, 19).error).toBeTruthy()
  })
  it('blocks a purchase without enough funds', () => {
    expect(buy({ ...shop, gold: 3 }, 'ladder', 2, 19).error).toBeTruthy()
  })
  it('does not charge for invalid geometry', () => {
    expect(buy(shop, 'snake', 18, 26).error).toBeTruthy()
    expect(shop.gold).toBe(8)
  })
  it('carries purchases, gold, dice sequence and best chain into the next blind', () => {
    const purchased = buy(shop, 'ladder', 2, 19).next!
    const state = advance(purchased)
    expect(state).toMatchObject({ stage: 1, tile: 1, total: 0, gold: 4, rolls: 6, nudges: 2, pending: null, phase: 'board', draws: 6, maxChain: 4 })
    expect(state.links).toEqual(purchased.links)
    expect(commit({ ...state, pending: 1 }, 0)!.next.tile).toBe(19)
  })
})

describe('Pit of Vipers', () => {
  it('starts with the specified ladder and snake endpoints, not the Classic starter links', () => {
    const state = initial('pit', 'brd_vipers')
    expect(state).toMatchObject({ boardId: 'brd_vipers', total: 0, rolls: 6, nudges: 2, tile: 1, gold: 0 })
    expect(state.links.filter(l => l.kind === 'ladder').map(l => [l.from, l.to])).toEqual([[4, 26], [16, 44]])
    expect(state.links.filter(l => l.kind === 'snake').map(l => [l.from, l.to])).toEqual([[26, 10], [32, 16], [44, 22], [54, 28], [68, 36], [84, 48]])
    expect(new Set(state.links.map(l => l.id)).size).toBe(8)
  })
  it('uses the 4 → 26 → 10 circuit for a starting roll of three', () => {
    const state = { ...initial('pit', 'brd_vipers'), pending: 3 }
    const result = commit(state, 0)!.result
    expect(result).toMatchObject({ tile: 10, points: 119, mult: 1.5, chain: 2, score: 178 })
    expect(result.events.map(e => e.tile)).toEqual([2, 3, 4, 26, 10])
  })
  it('keeps the board and its manual link through a shop visit', () => {
    const state: Run = { ...initial('pit', 'brd_vipers'), phase: 'shop', rolls: 0, gold: 4 }
    const next = advance(buy(state, 'ladder', 10, 32).next!)
    expect(next).toMatchObject({ boardId: 'brd_vipers', stage: 1, rolls: 6, tile: 1, nudges: 2, gold: 0 })
    const result = commit({ ...next, pending: 3 }, 0)!.result
    expect(result.events.filter(e => e.linkId).map(e => e.tile)).toEqual([26, 10, 32, 16, 44, 22])
    expect(result).toMatchObject({ points: 369, mult: 3.375, chain: 6, score: 1245, tile: 22 })
  })
  it('rejects an unknown board instead of silently loading Classic', () => {
    expect(() => initial('unknown', 'missing' as Parameters<typeof initial>[1])).toThrow()
  })
  it('keeps an explicit Classic start equivalent to the default start', () => {
    expect(initial('default')).toEqual(initial('default', 'brd_classic'))
  })
})
