import { expect, it } from 'vitest'
import { activeBoss, advance, buy, commit, initial, previewOdds, quota, roll, type Run } from '../src/core/runState'
import { loadRun, saveRun } from '../src/core/saveManager'
import { previewPlacement } from '../src/core/shopPreview'

const shifted=(i:number)=>initial('shift-'+i,'brd_classic',2,true,true)
it('keeps fixed bosses and the dice stream unchanged until a shuffled boss actually modifies the roll',()=>{
  const classic=initial('shift-7')
  expect(classic).toEqual(initial('shift-7','brd_classic',1,false,false))
  expect([2,5,8].map(stage=>activeBoss({...classic,stage}).id)).toEqual(['boss_short_board','boss_heavy_dice','boss_chain_dampener'])
  for(let draws=0;draws<54;draws++) expect(roll({...classic,draws}).pending).toBe(roll({...shifted(7),draws}).pending)
  expect(activeBoss({...shifted(7),stage:3}).id).toBe('boss_short_fuse')
  expect(activeBoss({...shifted(7),stage:6}).id).toBe('boss_quicksand')
  expect(activeBoss({...shifted(13),stage:8}).id).toBe('boss_parity_lock')
})

it('gives Hourglass four rolls and a discounted quota and rejects impossible save states',()=>{
  const s=advance({...shifted(7),phase:'shop',stage:4,rolls:0})
  expect(s.rolls).toBe(4)
  expect(quota(s)).toBe(1530)
  expect(quota({...s,coilRank:1})).toBe(1275)
  expect(advance({...s,phase:'shop',rolls:0}).rolls).toBe(6)
  const map=new Map<string,string>()
  const db={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)}}
  const pending=roll(s)
  expect(saveRun(pending,db)).toBe(true)
  expect(saveRun({...s,rolls:5},db)).toBe(false)
  expect(saveRun({...s,shuffle:1} as unknown as Run,db)).toBe(false)
  expect(loadRun(db)).toEqual(pending)
})

it('accounts for the Mire in both landing odds and the nudge budget',()=>{
  const s={...shifted(7),stage:8}
  expect(previewOdds(s)[0].result).toMatchObject({mire:true,score:1})
  expect(commit({...s,pending:2},-1)!.next.nudges).toBe(0)
  expect(commit({...s,pending:2},0)!.next).toMatchObject({nudges:2,total:286})
})

it('disables only even snake heads during Odd Tax and explains inactive placement',()=>{
  const shop:Run={...shifted(13),stage:7,phase:'shop',rolls:0,gold:20}
  expect(previewPlacement(shop,'snake',28,6)?.links).toBe(0)
  expect(previewPlacement(shop,'snake',29,7)?.links).toBe(1)
  const s=advance(buy(shop,'snake',28,6).next!)
  expect(commit({...s,pending:2},0)!.result).toMatchObject({tile:28,score:286})
  expect(commit({...s,stage:7,pending:2},0)!.result.chain).toBeGreaterThan(3)
  expect(s.links.some(l=>l.from===28)).toBe(true)
})

it.each(['brd_classic','brd_vipers'] as const)('can beat Odd Tax on %s in the single-link contract',board=>{
  const route=board==='brd_classic'?[[28,6],[38,9],[5,29],[29,7],[7,33],[33,11],[11,35],[35,5]]:
    [[10,32],[22,4],[5,31],[31,7],[7,33],[33,9],[9,35],[35,5]]
  let wins=0
  for(let i=0;i<100;i++){
    let s=initial('shift-'+i,board,2,true,true)
    if(activeBoss({...s,stage:8}).id!=='boss_parity_lock')continue
    for(let turn=0;turn<62&&(s.phase==='shop'||s.phase==='board');turn++){
      if(s.phase==='shop'){
        const [from,to]=route[s.stage]
        s=advance(buy(s,from>to?'snake':'ladder',from,to).next!)
      }else{
        const p=roll(s)
        let best=commit(p,0)!
        for(const n of [-1,1] as const){
          const alt=commit(p,n)
          if(alt&&alt.result.score>best.result.score)best=alt
        }
        s=best.next
      }
    }
    wins+=Number(s.phase==='won')
  }
  expect(wins).toBeGreaterThan(0)
})
