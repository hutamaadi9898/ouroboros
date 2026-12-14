import { describe, expect, it } from 'vitest'
import { advance, buy, buyDie, cashOut, initial, quota, shopLinkSpent, type Run } from '../src/core/runState'
import { readMeta, recordProgress } from '../src/core/metaProfile'
import { loadRun, saveRun } from '../src/core/saveManager'
import { previewPlacement } from '../src/core/shopPreview'

function store() {
  const db=new Map<string,string>()
  return {getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v)},removeItem:(k:string)=>{db.delete(k)}}
}

function shop(rank:1|2=2,singleLink=true):Run {
  return {...initial('contract','brd_classic',rank,singleLink),gold:20,phase:'shop',rolls:0,total:300}
}

describe('optional Bronze one-link contract', () => {
  it('does not silently change either standard mode, including old Bronze saves', () => {
    const db=store()
    for (const rank of [1,2] as const) {
      const before=shop(rank,false)
      expect(Object.hasOwn(before,'singleLink')).toBe(false)
      const first=buy(before,'snake',28,6).next!
      expect(saveRun(first,db)).toBe(true)
      const loaded=loadRun(db)!
      expect(loaded).toEqual(first)
      expect(shopLinkSpent(loaded)).toBe(false)
      expect(buy(loaded,'ladder',17,38).next?.gold).toBe(12)
    }
  })
  it('charges for one chosen link, not a preview, a failed attempt or a die', () => {
    const before=shop()
    expect(previewPlacement(before,'snake',28,6)).toMatchObject({links:4})
    expect(buy(before,'ladder',3,20).error).toBeTruthy()
    expect(shopLinkSpent(before)).toBe(false)
    const withOdds=buyDie(before,'die_odds').next!
    const placed=buy(withOdds,'snake',28,6).next!
    expect(placed.gold).toBe(11)
    expect(shopLinkSpent(placed)).toBe(true)
    expect(previewPlacement(placed,'ladder',17,38)).toBeNull()
    expect(buy(placed,'ladder',17,38).error).toContain('One link')
    expect(buy(placed,'snake',38,9).error).toContain('One link')
    const withBoth=buyDie(placed,'die_evens').next!
    expect(withBoth.gold).toBe(6)
    expect(shopLinkSpent(withBoth)).toBe(true)
    expect(withBoth.links.length).toBe(before.links.length+1)
    expect(before).toEqual(shop())
  })
  it('keeps a spent slot through reloading and grants a fresh one only in the next shop', () => {
    const db=store()
    const first=buy(shop(),'snake',28,6).next!
    expect(saveRun(first,db)).toBe(true)
    const restored=loadRun(db)!
    expect(shopLinkSpent(restored)).toBe(true)
    const board=advance(restored)
    expect(shopLinkSpent(board)).toBe(false)
    expect(saveRun(board,db)).toBe(true)
    const second=cashOut({...loadRun(db)!,total:5*quota(board)})
    expect(second.phase).toBe('shop')
    expect(shopLinkSpent(second)).toBe(false)
    expect(buy(second,'snake',38,9).next).toMatchObject({lastLinkStage:1,singleLink:true})
  })
  it('refuses incompatible flags, fabricated purchase counters and malformed rank data', () => {
    const db=store()
    const before=shop()
    const after=buy(before,'snake',28,6).next!
    expect(()=>initial('bad','brd_classic',1,true)).toThrow(/Bronze/)
    expect(saveRun(after,db)).toBe(true)
    for (const malformed of [
      {...before,coilRank:1}, {...before,singleLink:'yes'}, {...before,lastLinkStage:0},
      {...after,lastLinkStage:undefined}, {...after,lastLinkStage:0.5}, {...after,lastLinkStage:1},
      {...after,singleLink:false}, {...after,lastLinkStage:-1}, {...after,phase:'board',rolls:6},
      {...after,links:buy({...after,singleLink:false},'snake',38,9).next!.links}
    ]) expect(saveRun(malformed as Run,db)).toBe(false)
    expect(loadRun(db)).toEqual(after)
  })
  it('awards Circuit architect for a restricted win, never a standard win or failed attempt', () => {
    const db=store()
    const won:Run={...shop(),stage:8,phase:'won',total:6000}
    recordProgress('regular',{...won,singleLink:undefined},0,db)
    recordProgress('failed',{...won,total:20,phase:'lost'},0,db)
    expect(readMeta(db).achievements).not.toContain('Circuit architect')
    recordProgress('earned',won,0,db)
    recordProgress('earned',won,0,db)
    expect(readMeta(db).achievements).toEqual(expect.arrayContaining(['Bronze crown','Circuit architect']))
    expect(readMeta(db).wins).toBe(2)
  })
})
