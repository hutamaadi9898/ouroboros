import assert from 'node:assert/strict';
import {createServer} from 'vite';

const server = await createServer({
  configFile:false,appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},
  optimizeDeps:{noDiscovery:true,include:[]}
});
try {
  const {advance,buy,buyDie,commit,equipDie,initial,previewOdds,quota,roll,shopLinkSpent} =
    await server.ssrLoadModule('/src/core/runState.ts');
  const route=[[28,6],[38,9],[17,38],[20,38],[15,38],[18,38],[19,38],[16,38]];
  const extras=[[7,28],[8,38],[10,38],[11,38],[12,38],[13,38]];
  const evens=[[28,6],[38,9],[16,38],[18,38],[20,38],[8,38],[10,38],[12,38]];
  function purchase(s,[from,to]) {
    const item=buy(s,from>to?'snake':'ladder',from,to);
    assert.ok(item.next,item.error);
    return item.next;
  }
  function shop(s,policy) {
    let next=purchase(s,(policy==='evens'?evens:route)[s.stage]);
    if (s.singleLink) {
      assert.equal(shopLinkSpent(next),true);
      assert.match(buy(next,'ladder',7,28).error,/One link/);
    }
    if (s.stage===7 && policy==='bulk') next=extras.reduce(purchase,next);
    if (s.stage===7 && policy==='evens') {
      const die=buyDie(next,'die_evens');
      assert.ok(die.next,die.error);
      return equipDie(advance(die.next),'die_evens');
    }
    return advance(next);
  }
  function choose(drawn) {
    let best=commit(drawn,0);
    for (const nudge of [-1,1]) {
      const alt=commit(drawn,nudge);
      if (alt && alt.result.score>best.result.score) best=alt;
    }
    return best.next;
  }
  function sample(policy) {
    let wins=0;
    for (let i=0;i<500;i++) {
      let s=initial('strategy-'+i,'brd_classic',2,policy!=='bulk');
      for (let turn=0;turn<62 && (s.phase==='shop'||s.phase==='board');turn++) {
        s=s.phase==='shop'?shop(s,policy):choose(roll(s));
      }
      assert.ok(s.phase==='won'||s.phase==='lost');
      wins+=Number(s.phase==='won');
    }
    return wins;
  }
  function worstBlind(start) {
    let states=[start];
    let lowest=null;
    while (states.length) {
      const following=new Map();
      for (const s of states) {
        for (const {face} of previewOdds(s)) {
          const next=choose({...s,pending:face,draws:s.draws+1});
          if (next.phase!=='board') {
            if (!lowest || next.total<lowest.total) lowest=next;
          } else {
            const key=[next.tile,next.nudges,next.rolls].join(':');
            const prev=following.get(key);
            if (!prev || next.total<prev.total) following.set(key,next);
          }
        }
      }
      states=[...following.values()];
    }
    assert.ok(lowest);
    return lowest;
  }
  function lowerBounds(policy,rank) {
    const minima=[];
    let s=initial('exhaustive','brd_classic',rank,policy!=='bulk');
    for (let stage=0;stage<9;stage++) {
      const worst=worstBlind(s);
      minima.push(worst.total);
      assert.ok(worst.total>=quota(worst),JSON.stringify({policy,stage,minima}));
      if (stage===8) assert.equal(worst.phase,'won');
      else s=shop(worst,policy);
    }
    return minima;
  }
  const baseline=sample('restricted');
  assert.ok(baseline>0 && baseline<500);
  console.log(JSON.stringify({contract:'standard-die route without extra purchases',wins:baseline,seeds:500}));
  for (const policy of ['bulk','evens']) {
    const wins=sample(policy);
    assert.equal(wins,500);
    const minima=lowerBounds(policy,2);
    if (policy==='bulk') assert.deepEqual(lowerBounds(policy,1),minima);
    console.log(JSON.stringify({policy,wins,seeds:500,minimumByBlind:minima}));
  }
} finally {
  await server.close();
}
