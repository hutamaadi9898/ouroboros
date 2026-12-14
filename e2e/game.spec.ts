import { expect, test, type Page } from '@playwright/test';

async function open(page:Page){
  await page.goto('/');
  await expect(page.locator('#game')).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(page.locator('#game canvas')).toBeVisible();
  await expect(page.locator('[data-tile]')).toHaveCount(100);
}

test('guided chain, autosave, nudges, speed and replay',async ({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await open(page);
  await page.locator('#trace').click();
  await expect(page.locator('[data-odds]')).toHaveCount(6);
  await page.locator('#speed').click();
  await expect(page.locator('#speed')).toHaveText('2×');
  await page.locator('#roll').click();
  await expect(page.locator('#keep')).toHaveAttribute('data-score','286');
  await page.reload();
  await expect(page.locator('#game')).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(page.locator('#keep')).toHaveAttribute('data-score','286');
  await page.keyboard.press('Space');
  await expect(page.locator('#position')).toHaveText('28');
  await expect(page.locator('#total')).toHaveText('286');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#plus')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#nudges')).toHaveText('1');
  await expect(page.locator('#position')).toHaveText('58');
  await expect(page.locator('#rolls')).toHaveText('4');
  await page.locator('#restart').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#position')).toHaveText('58');
  expect(errors).toEqual([]);
});

test('touch controls remain usable at narrow widths',async ({browser})=>{
  const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await open(page);
  await page.locator('#roll').tap();
  await page.locator('#keep').tap();
  await expect(page.locator('#total')).toHaveText('286');
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
  await page.close();
});

test('starting layout and UTC daily seed survive reloading',async ({page})=>{
  await open(page);
  await page.locator('#restart').click();
  await page.locator('#layout').selectOption('brd_vipers');
  await page.locator('#daily').click();
  const date=await page.evaluate(()=>new Date().toISOString().slice(0,10));
  await expect(page.locator('#seed-input')).toHaveValue(date);
  await page.getByRole('button',{name:'Start run'}).click();
  await page.reload();
  await expect(page.locator('#layout-name')).toHaveText('Pit of Vipers');
  await expect(page.locator('#seed')).toContainText(date);
  await expect(page.locator('[data-tile="4"]')).toHaveAccessibleName(/ladder to 26/);
});

test('play every blind with a seeded build and place links through the shop',async ({page})=>{
  test.setTimeout(180000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page);
  await page.locator('#restart').click();
  await page.locator('#seed-input').fill('bench0');
  await page.getByRole('button',{name:'Start run'}).click();
  const purchases=[[28,6],[38,9],[17,38],[20,38],[15,38],[18,38],[19,38],[16,38]];
  for(let stage=0;stage<9;stage++){
    await expect(page.locator('#blind')).toHaveText(['Small Blind','Big Blind','Boss Blind'][stage%3]);
    await page.evaluate(()=>{
      for(let i=0;i<6 && document.getElementById('action')?.dataset.phase==='board';i++){
        document.getElementById('roll')!.click();
        const values=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-score]'));
        const best=values.sort((a,b)=>Number(b.dataset.score)-Number(a.dataset.score) || Number(b.id==='keep')-Number(a.id==='keep') || Number(b.id==='plus')-Number(a.id==='plus'))[0];
        best.click();
      }
    });
    if(stage===8)break;
    await expect(page.locator('#action')).toHaveAttribute('data-phase','shop');
    const [from,to]=purchases[stage];
    await page.locator(from>to?'#snake':'#ladder').click();
    if(stage===0){
      await page.locator('[data-tile="1"]').click();
      await expect(page.locator('#hint')).toContainText('free start');
    }
    await page.locator('[data-tile="'+from+'"]').click();
    await page.locator('[data-tile="'+to+'"]').click();
    await expect(page.locator('[data-tile="'+from+'"]')).toHaveClass(/entry/);
    await page.locator('#next').click();
  }
  await expect(page.locator('#action')).toHaveAttribute('data-phase','won');
  await page.locator('#again').click();
  await expect(page.locator('#ante')).toHaveText('Ante 1 / 3');
  await expect(page.locator('#total')).toHaveText('0');
});

test('buy, equip and resume loaded dice with distinct landing odds and local records',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page);
  await page.locator('#roll').press('Enter');
  await expect(page.locator('#keep')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#roll')).toBeFocused();
  await page.evaluate(()=>{
    for(let i=0;i<5 && document.getElementById('roll');i++){
      document.getElementById('roll')!.click();
      document.getElementById('keep')!.click();
    }
  });
  const before=Number(await page.locator('#gold').textContent());
  const purchase=page.locator('[data-purchase="die_evens"]');
  await purchase.click();
  await expect(page.locator('#gold')).toHaveText(String(before-5));
  await expect(purchase).toHaveCount(0);
  await page.locator('#next').click();
  const loaded=page.locator('[data-die="die_evens"]');
  await expect(loaded).toHaveAttribute('aria-pressed','false');
  await loaded.click();
  await page.reload();
  await expect(page.locator('#game')).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(loaded).toHaveAttribute('aria-pressed','true');
  await page.locator('#trace').click();
  await expect(page.locator('[data-odds]')).toHaveCount(3);
  await page.locator('#roll').click();
  await expect(page.locator('.dice h2')).toHaveText(/Face [246]/);
  await page.locator('#options').click();
  await expect(page.locator('#awards')).toContainText('First circuit');
});
