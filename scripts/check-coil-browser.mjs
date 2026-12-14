import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {preview} from 'vite';

const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM_EXECUTABLE});
let server;
try {
  if (!process.env.OURO_URL) {
    server=await preview({build:{outDir:process.env.OURO_DIST??'dist'},preview:{host:'127.0.0.1',port:4195}});
  }
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const get=selector=>page.locator(selector);
  const phase=()=>get('#action').getAttribute('data-phase');
  const tile=n=>get('[data-tile="'+n+'"]');
  const ready=()=>get('#game[data-ready=true]').waitFor({state:'visible'});
  const submit=async seed=>{
    await get('#seed-input').fill(seed);
    await get('#new-game button[type="submit"],#new-game button.primary').click();
    await ready();
  };
  const refresh=async()=>{
    await page.reload();
    await get('#menu-continue').click();
    await ready();
  };
  async function play(single) {
    const purchases=single?
      [[28,6],[38,9],[16,38],[18,38],[20,38],[8,38],[10,38],[12,38]]:
      [[28,6],[38,9],[17,38],[20,38],[15,38],[18,38],[19,38],[16,38]];
    let cashOuts=0;
    for (let stage=0;stage<9;stage++) {
      assert.equal(await phase(),'board');
      if (stage%3===2) {
        const goals=single?['600','1,800','5,760']:['500','1,500','4,800'];
        assert.equal(await get('#target').textContent(),goals[Math.floor(stage/3)]);
      }
      if (stage===8 && single) await get('[data-die="die_evens"]').click();
      cashOuts+=await page.evaluate(bank=>{
        for (let r=0;r<6 && document.getElementById('action').dataset.phase==='board';r++) {
          const skip=document.getElementById('cash-out');
          if (bank && skip) {
            skip.click();
            return 1;
          }
          document.getElementById('roll').click();
          const options=Array.from(document.querySelectorAll('[data-score]'));
          options.sort((a,b)=>Number(b.dataset.score)-Number(a.dataset.score)
            || Number(b.id==='keep')-Number(a.id==='keep')
            || Number(b.id==='plus')-Number(a.id==='plus'));
          options[0].click();
        }
        return 0;
      },single);
      if (stage===8) break;
      assert.equal(await phase(),'shop');
      const [from,to]=purchases[stage];
      await get(from>to?'#snake':'#ladder').click();
      if (stage===1) {
        await tile(80).click();
        await tile(60).hover();
        assert.match(await get('#hint').textContent(),/Inactive.*75/i);
        await tile(80).click();
      }
      await tile(from).click();
      if (stage===7) {
        await tile(to).hover();
        assert.match(await get('#hint').textContent(),/6 links/);
      }
      if (!stage) {
        await tile(3).hover();
        assert.match(await get('#hint').textContent(),/Loop.*8 links.*1,873/);
        await tile(6).hover();
        assert.match(await get('#hint').textContent(),/4 links.*483/);
      }
      await tile(to).click();
      if (single) {
        if (stage===5) await refresh();
        assert.equal(await get('#ladder').isDisabled(),true);
        assert.equal(await get('#snake').isDisabled(),true);
        if (stage===7) await get('[data-purchase="die_evens"]').click();
      }
      await get('#next').click();
    }
    assert.equal(await phase(),'won');
    if (single) assert.ok(cashOuts>0);
    return cashOuts;
  }
  await page.goto(process.env.OURO_URL??server.resolvedUrls.local[0]);
  await get('#menu-new').click();
  assert.equal(await get('#coil option[value="2"]').isDisabled(),true);
  assert.equal(await get('#coil option[value="single"]').count(),0);
  await submit('bench0');
  await play(false);
  await get('#menu-home').click();
  await get('#menu-new').click();
  assert.equal(await get('#coil option[value="2"]').isDisabled(),false);
  await get('#coil').selectOption('single');
  assert.match(await get('#single-note').innerText(),/Dice|dice/);
  await submit('strategy-2');
  const cashOuts=await play(true);
  await refresh();
  assert.equal(await phase(),'won');
  await get('#menu-home').click();
  await get('#menu-records').click();
  for (const award of ['Bronze crown','Circuit architect']) {
    const row=get('.trophies li.earned').filter({hasText:award});
    assert.equal(await row.count(),1);
    await row.locator('img').evaluate(img=>img.decode());
  }
  assert.match(await get('#records').textContent(),/2 wins.*2 runs/);
  await page.keyboard.press('Escape');
  await get('#menu-continue').click();
  await get('#again').click();
  assert.match(await get('#ante').innerText(),/Bronze/i);
  await get('#restart').click();
  assert.equal(await get('#coil').inputValue(),'single');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({copper:'won',singleLink:'won',cashOuts,reloadedAfterPurchase:true,awards:2,replay:'single'}));
} finally {
  await browser.close();
  await server?.close();
}
