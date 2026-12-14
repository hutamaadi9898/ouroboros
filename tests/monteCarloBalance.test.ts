import { expect, it } from 'vitest'
import { advance, buy, commit, initial, quota, roll } from '../src/core/runState'

function simulate(count: number, strategy: 'keep' | 'greedy') {
  let clears = 0
  let min = Infinity
  let max = 0
  let sum = 0
  for (let i = 0; i < count; i++) {
    let state = initial('starter-' + i)
    for (let r = 0; r < 6 && state.phase === 'board'; r++) {
      const pending = roll(state)
      let best = commit(pending, 0)!
      if (strategy === 'greedy') {
        for (const offset of [-1, 1] as const) {
          const choice = commit(pending, offset)
          if (choice && choice.result.score > best.result.score) best = choice
        }
      }
      state = best.next
    }
    if (state.phase === 'board' || state.rolls !== 0 || state.nudges < 0 || !Number.isSafeInteger(state.total)) {
      throw new Error('Invalid end state for starter-' + i)
    }
    if (state.total >= quota(state)) clears++
    min = Math.min(min, state.total)
    max = Math.max(max, state.total)
    sum += state.total
  }
  return { clears, min, max, sum }
}

it('replays 5,000 seeded Classic Small Blinds with greedy one-roll nudging and no zero-score rounds', () => {
  const sample = simulate(5000, 'greedy')
  expect(sample.min).toBeGreaterThan(0)
  expect(sample.max).toBeGreaterThan(sample.min)
  expect(sample.clears).toBeGreaterThan(4750)
  expect(simulate(5000, 'greedy')).toEqual(sample)
  expect(sample.clears).toBeGreaterThan(simulate(5000, 'keep').clears)
}, 30000)

function simulateCircuit(purchases: readonly [number, number][]) {
  let wins = 0
  for (let i = 0; i < 500; i++) {
    let state = initial('strategy-' + i)
    for (let turns = 0; turns < 62 && (state.phase === 'board' || state.phase === 'shop'); turns++) {
      if (state.phase === 'shop') {
        const purchase = purchases[state.stage]
        if (purchase) {
          const [from, to] = purchase
          const result = buy(state, from > to ? 'snake' : 'ladder', from, to)
          if (!result.next) throw new Error(result.error)
          state = result.next
        }
        state = advance(state)
      } else {
        const pending = roll(state)
        let best = commit(pending, 0)!
        for (const offset of [-1, 1] as const) {
          const alternative = commit(pending, offset)
          if (alternative && alternative.result.score > best.result.score) best = alternative
        }
        state = best.next
      }
    }
    if (state.phase === 'won') wins++
    else if (state.phase !== 'lost') throw new Error('Unfinished run: ' + state.seed)
  }
  return wins
}

it('keeps the three-ante slice winnable while preventing the two-snake auto-win across 500 paired seeds', () => {
  const twoSnakes = simulateCircuit([[28, 6], [38, 9]])
  const expanded = simulateCircuit([[28, 3], [38, 9], [4, 28], [7, 28], [10, 28], [13, 38], [12, 28], [8, 38]])
  expect(twoSnakes).toBe(1)
  expect(expanded).toBe(272)
}, 30000)
