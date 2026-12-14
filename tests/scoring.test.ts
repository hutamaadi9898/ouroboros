import { describe, expect, it } from 'vitest'
import { add, big, compare, formatScore, multiply } from '../src/core/scoring'

describe('normalized scores', () => {
  it('canonicalizes zero even with a large exponent', () => {
    expect(big(0, 123)).toEqual({ mantissa: 0, exponent: 0 })
  })
  it('normalizes decimal coefficients with an explicit exponent', () => {
    expect(big(375, 21)).toEqual({ mantissa: 3.75, exponent: 23 })
    expect(big(.025)).toEqual({ mantissa: 2.5, exponent: -2 })
  })
  it('normalizes repeated endgame multiplications beyond JS integer and floating-point limits', () => {
    let score = big(1)
    for (let i = 0; i < 20; i++) score = multiply(score, big(1, 20))
    expect(score).toEqual({ mantissa: 1, exponent: 400 })
    expect(compare(score, big(9.99, 399))).toBe(1)
    expect(compare(big(1, 400), score)).toBe(0)
  })
  it('adds across decades with a carry', () => {
    expect(add(big(9.5, 34), big(5, 33))).toEqual(big(1, 35))
  })
  it('orders fractional, zero, and giant scores consistently', () => {
    expect(compare(big(0), big(.01))).toBe(-1)
    expect(compare(big(2, 400), big(9, 400))).toBe(-1)
    expect(compare(big(9, 399), big(1, 400))).toBe(-1)
  })
  it.each([Infinity, NaN, -1])('rejects invalid input %s', value => {
    expect(() => big(value)).toThrow()
  })
  it.each([[0, '0'], [487250, '487,250'], [4_820_000, '4.82M'], [12_400_000_000, '12.4B'], [3_180_000_000_000, '3.18T'], [1.42e15, '1.42e15']] as const)('formats %s as %s', (value, text) => {
    expect(formatScore(value)).toBe(text)
    expect(formatScore(big(value))).toBe(text)
  })
})
