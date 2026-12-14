import { describe, expect, it } from 'vitest'
import { initial, buy, type Run } from '../src/core/runState'
import { previewPlacement } from '../src/core/shopPreview'

function shop(board:Run['boardId']='brd_classic'):Run {
  return { ...initial('preview',board), phase:'shop', rolls:0, gold:12 }
}

describe('a proposed link from its own entry tile', () => {
  it('distinguishes the recharging circuit from a path that ends on 38', () => {
    const before=shop()
    expect(previewPlacement(before,'snake',28,3)).toEqual({links:8,points:370,mult:5.0625,score:1873,loops:true})
    expect(previewPlacement(before,'snake',28,6)).toEqual({links:4,points:215,mult:2.25,score:483,loops:false})
    expect(before).toEqual(shop())
  })
  it('keeps the approach walk out of the score and still exposes a lone snake multiplier', () => {
    expect(previewPlacement(shop(),'ladder',2,19)).toEqual({links:1,points:85,mult:1,score:85,loops:false})
    expect(previewPlacement(shop(),'snake',28,8)).toEqual({links:1,points:0,mult:1.5,score:0,loops:false})
  })
  it('uses the selected board layout, both charges and the regular overdrive multiplier', () => {
    const pit=shop('brd_vipers')
    expect(previewPlacement(pit,'ladder',10,32)).toEqual({links:4,points:250,mult:2.25,score:562,loops:false})
    const extended=buy(pit,'ladder',10,32).next!
    expect(previewPlacement(extended,'snake',22,4)).toEqual({links:12,points:580,mult:1.5**7*2,score:19819,loops:true})
  })
  it('shows a consistent base route regardless of the previous boss or rank', () => {
    const before=shop()
    const advanced={...before,stage:5,coilRank:2 as const}
    expect(previewPlacement(advanced,'snake',28,3)).toEqual(previewPlacement(before,'snake',28,3))
  })
  it('suppresses bought, unaffordable, occupied, impossible and off-board placements', () => {
    const before=shop()
    const bought=buy(before,'snake',28,3).next!
    for (const state of [bought,initial('board'),{...before,gold:3}]) expect(previewPlacement(state,'snake',28,3)).toBeNull()
    for (const [from,to] of [[1,18],[3,25],[9,11],[2,7],[2,90],[28,100],[10,31.5]]) {
      expect(previewPlacement(before,'ladder',from,to)).toBeNull()
    }
  })
})
