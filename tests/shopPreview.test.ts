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
  it('uses the next Dampener cap and drops Overdrive before the last blind', () => {
    const before={...shop(),stage:7}
    expect(previewPlacement(before,'snake',28,3)).toEqual({links:6,points:275,mult:3.375,score:928,loops:true})
    const pit=buy({...shop('brd_vipers'),stage:7},'ladder',10,32).next!
    expect(previewPlacement(pit,'snake',22,4)).toEqual({links:6,points:360,mult:3.375,score:1215,loops:false})
  })
  it('clips an upcoming Short Board climb, adds the summit bonus, and marks unreachable links inactive', () => {
    const before={...shop(),stage:1}
    expect(previewPlacement(before,'ladder',70,90)).toEqual({links:1,points:75,mult:1,score:75,loops:false})
    for (const from of [75,80]) {
      expect(previewPlacement(before,'snake',from,60)).toEqual({links:0,points:0,mult:1,score:0,loops:false})
      expect(previewPlacement({...before,stage:2},'snake',from,60)?.links).toBe(1)
    }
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
