import { describe, expect, it } from 'vitest'
import { activeDie, advance, buyDie, commit, dieBag, equipDie, initial, previewOdds, roll, type Run } from '../src/core/runState'
import { migrateSave } from '../src/core/saveManager'
import legacy from './legacyRun.json'

const pit = initial('dice', 'brd_vipers')
const shop: Run = { ...pit, phase: 'shop', rolls: 0, gold: 5 }
const odd = () => equipDie(advance(buyDie(shop, 'die_odds').next!), 'die_odds')
const even = () => equipDie(pit, 'die_evens')

describe('equipped dice', () => {
  it('starts Classic with Standard and Pit with both Standard and Loaded Evens', () => {
    expect(dieBag(initial('dice'))).toEqual(['die_standard'])
    expect(dieBag(pit)).toEqual(['die_standard', 'die_evens'])
    expect(activeDie(pit).id).toBe('die_standard')
  })
  it('resolves the Standard starter when a pre-dice save is loaded', () => {
    const state = migrateSave(JSON.stringify(legacy))!
    expect(dieBag(state)).toEqual(['die_standard'])
    expect(activeDie(state).id).toBe('die_standard')
  })
  it('selects an owned die without spending a draw, roll, or nudge', () => {
    expect(even()).toMatchObject({ dieId: 'die_evens', rolls: 6, draws: 0, nudges: 2 })
    expect(activeDie(pit).id).toBe('die_standard')
  })
  it('allows switching back to Standard before rolling', () => {
    expect(equipDie(even(), 'die_standard')).toEqual(pit)
  })
  it('blocks unowned selections', () => {
    expect(equipDie(pit, 'die_odds')).toEqual(pit)
  })
  it('locks a pending roll to the die that generated it', () => {
    const waiting = roll(even())
    expect(equipDie(waiting, 'die_standard')).toEqual(waiting)
    expect(previewOdds(waiting)).toHaveLength(1)
    expect(previewOdds(waiting)[0]).toMatchObject({ face: waiting.pending, probability: 1 })
    expect(activeDie(equipDie(commit(waiting, 0)!.next, 'die_standard')).id).toBe('die_standard')
  })
  it('blocks switching from shop and completed states', () => {
    for (const phase of ['shop', 'lost', 'won'] as const) {
      const ended = { ...shop, phase }
      expect(equipDie(ended, 'die_evens')).toEqual(ended)
    }
  })
  it('spends five gold without auto-equipping the purchased die', () => {
    const next = buyDie(shop, 'die_odds').next!
    expect(next.gold).toBe(0)
    expect(activeDie(next).id).toBe('die_standard')
    expect(dieBag(advance(next))).toEqual(['die_standard', 'die_evens', 'die_odds'])
    expect(dieBag(shop)).toEqual(['die_standard', 'die_evens'])
    expect(shop.gold).toBe(5)
  })
  it('rejects duplicate dice, insufficient gold and purchases outside the shop', () => {
    expect(buyDie(shop, 'die_evens').error).toBeTruthy()
    expect(buyDie({ ...shop, gold: 4 }, 'die_odds').error).toBeTruthy()
    expect(buyDie({ ...pit, gold: 10 }, 'die_odds').error).toBeTruthy()
  })
  it('translates each physical slot to the correct loaded face without additional RNG draws', () => {
    for (let i = 0; i < 120; i++) {
      const seed = 'face-' + i
      const reference = roll({ ...pit, seed }).pending!
      const evenFace = roll({ ...even(), seed }).pending
      const oddFace = roll({ ...odd(), seed }).pending
      expect(evenFace).toBe(Math.ceil(reference / 2) * 2)
      expect(oddFace).toBe(evenFace! - 1)
    }
  })
  it('uses three equally weighted outcomes for each loaded die', () => {
    expect(previewOdds(even()).map(p => p.face)).toEqual([2, 4, 6])
    expect(previewOdds(odd()).map(p => p.face)).toEqual([1, 3, 5])
    for (const state of [even(), odd()]) {
      expect(previewOdds(state).every(p => p.probability === 1 / 3)).toBe(true)
    }
  })
  it('applies Lead Cup after die selection to both loaded dice', () => {
    expect(previewOdds({ ...even(), stage: 5 }).map(p => p.face)).toEqual([1, 3, 5])
    expect(previewOdds({ ...odd(), stage: 5 }).map(p => p.face)).toEqual([1, 2, 4])
  })
  it('permits nudging a loaded even face onto a known odd circuit entry', () => {
    const state = { ...even(), pending: 2 }
    expect(commit(state, 1)!.next).toMatchObject({ dieId: 'die_evens', tile: 10, total: 178, nudges: 1 })
  })
})
