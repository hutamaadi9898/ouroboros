import { describe, expect, it } from 'vitest'
import { circuitLab } from '../src/core/circuitLab'
import { resolveRoll } from '../src/core/chainResolver'
import { activeBoss, commit, initial, roll, type Run } from '../src/core/runState'

describe('Circuit Lab', () => {
  it('publishes three serializable, replayable boards with exactly one best choice apiece', () => {
    expect(circuitLab.map(p=>p.id)).toEqual(['route','nudge','odd-tax'])
    expect(JSON.parse(JSON.stringify(circuitLab))).toEqual(circuitLab)
    expect(circuitLab.map(p=>p.best)).toEqual([0,1,-1])
    for (const puzzle of circuitLab) {
      expect(puzzle.options.map(o=>o.nudge)).toEqual([-1,0,1])
      expect(puzzle.options.map(o=>o.label)).toEqual(['−1','Keep','+1'])
      const scores=puzzle.options.map(o=>o.score)
      expect(new Set(scores).size).toBe(3)
      expect(puzzle.options.filter(o=>o.score===Math.max(...scores)).map(o=>o.nudge)).toEqual([puzzle.best])
      expect(puzzle.diagramAlt).toBeTruthy()
      expect(puzzle.explanation).toBeTruthy()
    }
  })

  it('replays all nine options from the diagram alone, including the inactive snake', () => {
    for (const puzzle of circuitLab) {
      for (const option of puzzle.options) {
        const steps=puzzle.face+option.nudge
        const replay=resolveRoll({tile:puzzle.tile,steps:[steps],links:puzzle.links})
        expect(option.landing).toBe(puzzle.tile+steps)
        expect(option.path).toEqual([option.landing,...replay.events.filter(e=>e.linkId).map(e=>e.tile)])
        expect(option.path.at(-1)).toBe(option.tile)
        expect(option.path).toHaveLength(option.chain+1)
        expect(option.explanation).toBeTruthy()
        expect(replay).toMatchObject({tile:option.tile,points:option.points,mult:option.mult,score:option.score,chain:option.chain})
      }
    }
  })

  it('matches the published opening and rounds only after multiplying both climbs', () => {
    const first=circuitLab[0]
    const drawn=roll(initial('FIRST-30'))
    expect([first.tile,first.face]).toEqual([1,2])
    expect(first.face).toBe(drawn.pending)
    expect(first.options.map(o=>o.score)).toEqual([3,286,9])
    expect(first.options[1]).toMatchObject({path:[3,21,9,28],points:6+(18+19)*5,mult:1.5,score:286})
    expect(commit(drawn,0)!.next.total).toBe(286)
  })

  it('makes redirecting into two climbs beat the tallest single ladder', () => {
    const lesson=circuitLab[1]
    expect([lesson.tile,lesson.face]).toEqual([1,4])
    expect(lesson.options.map(o=>o.path)).toEqual([[4,28],[5,35],[6,25,14,38]])
    expect(lesson.options.map(o=>o.score)).toEqual([9+24*5,12+30*5,(15+(19+24)*5)*1.5])
  })

  it('changes the correct move under Odd Tax instead of merely describing the rule', () => {
    const lesson=circuitLab[2]
    const base=initial('shift-13','brd_classic',1,false,true)
    const links=[...base.links,...lesson.links.map(link=>({...link,frozen:false}))]
    const state:Run={...base,links,stage:8,tile:24,pending:4}
    expect(activeBoss(state).id).toBe('boss_parity_lock')
    expect(lesson.links.filter(link=>link.frozen).map(link=>link.from)).toEqual([28])
    expect(lesson.options.map(o=>o.score)).toEqual([(9+19*5)*1.5,12,15+28*5])
    expect(lesson.options[0].score-lesson.options[2].score).toBe(1)
    const scores=(stage:number)=>lesson.options.map(o=>commit({...state,stage},o.nudge)!.result.score)
    expect(scores(8)).toEqual([156,12,155])
    expect(scores(7)).toEqual([156,1933,155])
  })
})
