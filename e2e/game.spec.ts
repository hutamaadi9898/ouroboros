import { expect, test, type Page } from '@playwright/test';

async function open(page:Page){
  await page.goto('/');
  await page.locator('#menu-start').click();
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
  await page.locator('[data-tile="1"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-tile="2"]')).toHaveAccessibleName(/16.7% chance/);
  await expect(page.locator('[data-odds]')).toHaveCount(6);
  await page.locator('#speed').click();
  await expect(page.locator('#speed')).toHaveText('2×');
  await page.locator('#roll').click();
  await expect(page.locator('#keep')).toHaveAttribute('data-score','286');
  await page.reload();
  await page.locator('#menu-continue').click();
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
  await page.locator('#menu-continue').click();
  await expect(page.locator('#layout-name')).toBeVisible();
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
    if(stage===0){
      const target=page.locator('[data-tile="6"]');
      await expect(target).toHaveClass(/destination/);
      await page.locator('[data-tile="3"]').hover();
      await expect(page.locator('#hint')).toContainText('Loop · 8 links · +1,873');
      await target.hover();
      await expect(page.locator('#hint')).toContainText('4 links · +483');
    }
    await page.locator('[data-tile="'+to+'"]').click();
    await expect(page.locator('[data-tile="'+from+'"]')).toHaveClass(/entry/);
    await page.locator('#next').click();
  }
  await expect(page.locator('#action')).toHaveAttribute('data-phase','won');
  await page.locator('#restart').click();
  await page.locator('#coil').selectOption('single');
  await expect(page.locator('#single-note')).toContainText('One ladder or snake');
  await page.keyboard.press('Escape');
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
  await page.locator('#menu-continue').click();
  await expect(page.locator('#game')).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(loaded).toHaveAttribute('aria-pressed','true');
  await page.locator('#trace').click();
  await expect(page.locator('[data-odds]')).toHaveCount(3);
  await page.locator('#roll').click();
  await expect(page.locator('.dice h2')).toHaveText(/Face [246]/);
  await page.locator('#options').click();
  await expect(page.locator('#awards')).toContainText('First circuit');
});

test('title, trophies, settings and daily practice preserve the pending run until confirmed',async ({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await expect(page.locator('#menu-start')).toBeVisible();
  await expect(page.locator('#menu-continue')).toBeHidden();
  await expect(page.locator('#game canvas')).toHaveCount(0);
  await expect(page.locator('#menu-codex')).toHaveAttribute('href',/codex.html/);
  await page.locator('#menu-records').click();
  await expect(page.locator('.trophies li')).toHaveCount(10);
  await expect(page.locator('.trophies')).toContainText('Trigger 3 links in a roll');
  await page.keyboard.press('Escape');
  await page.locator('#menu-options').click();
  await page.locator('#reduced').check();
  await page.keyboard.press('Escape');
  await page.locator('#menu-start').press('Enter');
  await expect(page.locator('#roll')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu-continue')).toBeFocused();
  await page.locator('#menu-daily').click();
  await expect(page.locator('#seed-input')).not.toBeEditable();
  await expect(page.locator('#content')).toContainText('replaces your current run');
  await expect(page.locator('#coil option[value="2"]')).toBeDisabled();
  await expect(page.locator('#new-game .primary')).toBeInViewport({ratio:1});
  await page.keyboard.press('Escape');
  await page.locator('#menu-continue').press('Enter');
  await expect(page.locator('#keep')).toBeFocused();
  await expect(page.locator('#keep')).toHaveAttribute('data-score','286');
  await page.locator('#menu-home').click();
  await page.locator('#menu-daily').click();
  const date=await page.evaluate(()=>new Date().toISOString().slice(0,10));
  await expect(page.locator('#seed-input')).toHaveValue(date);
  await page.locator('#new-game .primary').click();
  await expect(page.locator('#seed')).toContainText(date);
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await expect(page.locator('#roll')).toBeEnabled();
});

test('standard gamepad: one action per release, title, roll, return and modal navigation',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const pad={connected:true,index:0,mapping:'standard',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    window.addEventListener('test-pad',event=>{
      const control=(event as CustomEvent<number>).detail;
      pad.buttons.forEach((button,index)=>{button.pressed=index===control});
      pad.axes[1]=control===16 ? .93 : 0;
    });
  });
  const press=async (key:number,hold=false)=>{
    await page.evaluate(async ({key,hold})=>{
      const step=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      window.dispatchEvent(new CustomEvent('test-pad',{detail:key}));
      await step();
      if(!hold){
        window.dispatchEvent(new CustomEvent('test-pad',{detail:-1}));
        await step();
      }
    },{key,hold});
  };
  await page.goto('/');
  await expect(page.locator('#menu-start')).toBeVisible();
  await press(0,true);
  await expect(page.locator('#roll')).toBeFocused({timeout:20000});
  await press(-1);
  await press(0);
  await expect(page.locator('#keep')).toBeFocused();
  await press(0);
  await expect(page.locator('#total')).toHaveText('286');
  await press(1);
  await expect(page.locator('#menu-continue')).toBeFocused();
  await press(16);
  await expect(page.locator('#menu-new')).toBeFocused();
  await press(15);
  await expect(page.locator('#menu-daily')).toBeFocused();
  await press(0);
  await expect(page.locator('#dialog')).toBeVisible();
  await press(13);
  await expect(page.locator('#layout')).toBeFocused();
  await press(15);
  await expect(page.locator('#layout')).toHaveValue('brd_vipers');
  await press(1);
  await expect(page.locator('#dialog')).toBeHidden();
  await expect(page.locator('#menu-daily')).toBeFocused();
  for(const [width,height] of [[1280,800],[320,568]]){
    await page.setViewportSize({width,height});
    await press(14);
    await expect(page.locator('#menu-new')).toBeFocused();
    await press(13);
    await expect(page.locator('#menu-help')).toBeFocused();
    await press(15);
    await expect(page.locator('#menu-lab')).toBeFocused();
    await expect(page.locator('#menu-lab')).toHaveAttribute('href','./lab.html');
    await press(15);
    await expect(page.locator('#menu-codex')).toBeFocused();
    await page.locator('#menu-daily').focus();
  }
});

test('last roll remains readable through pointer changes, reload and another choice',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page);
  await page.locator('#speed').click();
  await page.locator('#roll').press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('#total')).toHaveText('286');
  await expect(page.locator('#receipt')).toContainText('191 × 1.5');
  await expect(page.locator('#receipt b')).toHaveText('+286');
  await page.locator('[data-tile="1"]').hover();
  await expect(page.locator('#receipt')).toContainText('+286');
  await page.reload();
  await page.locator('#menu-continue').click();
  await expect(page.locator('#hint')).toContainText('Quota met');
  await expect(page.locator('#receipt')).toContainText('+286');
  await page.locator('#roll').click();
  await expect(page.locator('#keep')).toBeVisible();
  await expect(page.locator('#receipt')).toContainText('+286');
});

test('short landscape keeps board, score and both commands in view',async ({page})=>{
  await page.setViewportSize({width:667,height:375});
  await open(page);
  await expect(page.locator('#surface')).toBeInViewport({ratio:1});
  await expect(page.locator('#roll')).toBeInViewport({ratio:1});
  await expect(page.locator('#total')).toBeInViewport({ratio:1});
  await expect(page.locator('#tiles .inspect')).toHaveCount(0);
  await page.locator('#roll').click();
  await expect(page.locator('#keep')).toBeInViewport({ratio:1});
  await expect(page.locator('#total')).toBeInViewport({ratio:1});
  await expect(page.locator('#keep')).toHaveAttribute('data-score','286');
});
