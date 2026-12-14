import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';

const server = await createServer({
  configFile:false, appType:'custom',
  server:{middlewareMode:true,watch:null,hmr:false},
  optimizeDeps:{noDiscovery:true,include:[]}
});
try {
  const {advance,buy,canCashOut,cashOut,commit,equipDie,initial,quota,reward,roll} = await server.ssrLoadModule('/src/core/runState.ts');
  const {loadRun,migrateSave,saveRun} = await server.ssrLoadModule('/src/core/saveManager.ts');
  const legacy = migrateSave(await readFile(new URL('../tests/legacyRun.json',import.meta.url),'utf8'));
  assert.equal(legacy.coilRank,undefined);
  assert.equal(quota({...legacy,stage:2}),500);
  assert.equal(commit(legacy,0).next.total,286);
  const copper = initial('coil');
  const bronze = initial('coil','brd_classic',2);
  assert.deepEqual(copper,initial('coil','brd_classic',1));
  assert.equal(Object.hasOwn(copper,'coilRank'),false);
  const targets = s => Array.from({length:9},(_,stage) => quota({...s,stage}));
  assert.deepEqual(targets(copper),[220,340,500,700,1050,1500,2200,3300,4800]);
  assert.deepEqual(targets(bronze),[220,340,600,700,1050,1800,2200,3300,5760]);
  for (const stage of [2,5,8]) {
    const state = {...bronze,stage,pending:1,rolls:1};
    const target = quota(state);
    const won = commit({...state,total:target-3},0).next;
    assert.equal(won.phase,stage === 8 ? 'won' : 'shop');
    assert.equal(commit({...state,total:target-4},0).next.phase,'lost');
    assert.equal(reward({...state,total:target*2}),reward({...state,total:target*2-1})+1);
    assert.equal(reward({...state,total:target*5}),reward({...state,total:target*5-1})+1);
    for (let draws=0;draws<54;draws++) {
      assert.equal(roll({...copper,draws,stage}).pending,roll({...bronze,draws,stage}).pending);
    }
  }
  const db = new Map();
  const storage = {getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
  const pending = roll(equipDie(initial('pit','brd_vipers',2),'die_evens'));
  assert.equal(saveRun(pending,storage),true);
  assert.deepEqual(loadRun(storage),pending);
  for (const coilRank of [null,false,0,-1,1.5,3,8,'2',{},[]]) {
    assert.throws(()=>initial('bad','brd_classic',coilRank),/Unsupported Coil/);
    assert.equal(saveRun({...pending,coilRank},storage),false);
    assert.deepEqual(loadRun(storage),pending);
  }
  assert.equal(saveRun(copper,storage),true);
  db.set('ouroboros_save_v1','{');
  assert.deepEqual(loadRun(storage),pending);

  const orders = {
    brd_classic:[[28,3],[38,9],[4,28],[7,28],[10,28],[13,38],[12,28],[8,38]],
    brd_vipers:[[10,32],[22,4],[6,26],[24,10],[27,10],[3,26],[8,26],[9,26]]
  };
  function play(seed,boardId,rank,purchases=orders[boardId],bank=false,priority=[-1,1]) {
    let s=initial(seed,boardId,rank);
    for (let turn=0;turn<62 && (s.phase==='board'||s.phase==='shop');turn++) {
      if (s.phase==='shop') {
        const [from,to]=purchases[s.stage];
        const purchase=buy(s,from>to?'snake':'ladder',from,to);
        assert.ok(purchase.next,purchase.error);
        s=advance(purchase.next);
      } else if (bank && canCashOut(s)) {
        s=cashOut(s);
      } else {
        const drawn=roll(s);
        let best=commit(drawn,0);
        for (const nudge of priority) {
          const alt=commit(drawn,nudge);
          if (alt && alt.result.score>best.result.score) best=alt;
        }
        s=best.next;
      }
    }
    assert.equal(s.coilRank??1,rank);
    assert.ok(s.phase==='won'||s.phase==='lost');
    return s;
  }
  for (const boardId of Object.keys(orders)) {
    const result={boardId,seeds:500,copperWins:0,bronzeWins:0,firstBronzeWin:null};
    for (let i=0;i<result.seeds;i++) {
      const seed='strategy-'+i;
      const easy=play(seed,boardId,1);
      const hard=play(seed,boardId,2);
      result.copperWins+=Number(easy.phase==='won');
      if (hard.phase==='won') {
        assert.equal(easy.phase,'won');
        result.bronzeWins++;
        result.firstBronzeWin??=seed;
      }
    }
    if (boardId==='brd_classic') assert.equal(result.copperWins,272);
    assert.ok(result.bronzeWins>0 && result.bronzeWins<result.copperWins);
    console.log(JSON.stringify(result));
  }
  const route=[[28,6],[38,9],[17,38],[20,38],[15,38],[18,38],[19,38],[16,38]];
  for (const rank of [1,2]) {
    const pacing={rank,seeds:500,fullRolls:0,bankedRolls:0,fullWins:0,bankedWins:0};
    for (let i=0;i<pacing.seeds;i++) {
      const full=play('strategy-'+i,'brd_classic',rank,route,false,[1,-1]);
      const banked=play('strategy-'+i,'brd_classic',rank,route,true,[1,-1]);
      pacing.fullRolls+=full.draws;
      pacing.bankedRolls+=banked.draws;
      pacing.fullWins+=Number(full.phase==='won');
      pacing.bankedWins+=Number(banked.phase==='won');
    }
    assert.ok(pacing.bankedRolls<pacing.fullRolls);
    assert.ok(pacing.bankedWins>0 && pacing.fullWins>0);
    console.log(JSON.stringify(pacing));
  }
} finally {
  await server.close();
}
