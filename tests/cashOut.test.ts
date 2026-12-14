import { describe, expect, it } from 'vitest'
import { advance, canCashOut, cashOut, commit, initial, quota, reward, roll, type Run } from '../src/core/runState'
import { loadRun, saveRun } from '../src/core/saveManager'

function ready(overrides: Partial<Run> = {}):Run {
  const state={...initial('bank'), tile:28, draws:2, rolls:4, nudges:1, maxChain:8, gold:14, ...overrides}
  return {...state,total:5*quota(state)}
}

describe('banking a blind early at the maximum bonus', () => {
  it('can take the full payout without mutating the original or consuming a future die', () => {
    const before=ready()
    const after=cashOut(Object.freeze(before))
    expect(after).toEqual({...before,phase:'shop',rolls:0,gold:23})
    expect(before).toEqual(ready())
    expect(cashOut(after)).toBe(after)
    expect(roll(advance(after)).pending).toBe(roll(before).pending)
  })
  it('uses the same payout and terminal state as playing the final die, for both ranks and all blinds', () => {
    for (const coilRank of [1,2] as const) {
      for (let stage=0;stage<9;stage++) {
        const before=ready({stage,coilRank,boardId:'brd_vipers',gold:29})
        const banked=cashOut(before)
        const natural=commit({...before,rolls:1,tile:1,pending:1},0)!.next
        expect(banked.phase).toBe(stage===8?'won':'shop')
        expect(banked.gold).toBe(stage===8?before.gold:before.gold+reward(before))
        expect([banked.phase,banked.gold,banked.rolls]).toEqual([natural.phase,natural.gold,natural.rolls])
        expect(banked.total).toBe(before.total)
        expect(banked.coilRank).toBe(coilRank)
      }
    }
  })
  it('leaves the player free to continue rolling and blocks a cash-out with a pending die', () => {
    const before=ready()
    expect(canCashOut(before)).toBe(true)
    const pending=roll(before)
    expect(canCashOut(pending)).toBe(false)
    expect(cashOut(pending)).toBe(pending)
    expect(commit(pending,0)!.next.rolls).toBe(3)
  })
  it('refuses early or duplicate settlements including a Copper-sized payout on Bronze', () => {
    const before=ready({stage:2,coilRank:2})
    const rejected: Run[]=[
      {...before,total:before.total-1},
      {...before,total:2500},
      {...before,rolls:0},
      {...before,phase:'shop'},
      {...before,phase:'lost'},
      {...before,phase:'won'}
    ]
    for (const state of rejected) {
      expect(canCashOut(state)).toBe(false)
      expect(cashOut(state)).toBe(state)
    }
  })
  it('restores an early Bronze win without turning it back into a playable blind or paying twice', () => {
    const db=new Map<string,string>()
    const storage={getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v)},removeItem:(k:string)=>{db.delete(k)}}
    const won=cashOut(ready({stage:8,coilRank:2,draws:48}))
    expect(won).toMatchObject({phase:'won',rolls:0,gold:14,coilRank:2})
    expect(saveRun(won,storage)).toBe(true)
    const restored=loadRun(storage)!
    expect(restored).toEqual(won)
    expect(advance(restored)).toBe(restored)
    expect(cashOut(restored)).toBe(restored)
  })
})
