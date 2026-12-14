import { expect, test, type Page } from '@playwright/test';

const mainChunk = /\/assets\/titleBoard-[^/]+\.js(?:\?.*)?$/;
async function startIfTitleIsReady(page:Page) {
  const start=page.locator('#menu-start');
  if (await start.isVisible() && await start.isEnabled()) await start.click();
}
async function waitForEngineRequest(page:Page, requested:()=>boolean) {
  const end=Date.now()+15000;
  while (!requested() && Date.now()<end) {
    await startIfTitleIsReady(page);
    await page.waitForTimeout(100);
  }
  expect(requested()).toBe(true);
}
test('real readiness gates the splash while the engine is in flight', async ({page})=>{
  let requested=false;
  let release:()=>void=()=>undefined;
  const gate=new Promise<void>(done=>{release=done});
  await page.route(mainChunk, async route=>{
    requested=true;
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('#menu-start')).toBeEnabled({timeout:15000});
    expect(requested).toBe(false);
    await waitForEngineRequest(page,()=>requested);
    await expect(page.locator('#loading')).toBeVisible();
    await expect(page.locator('#loading-copy')).toBeVisible();
    await expect(page.locator('#loading-retry')).toBeHidden();
    release();
    await expect(page.locator('#loading')).toBeHidden({timeout:25000});
    await startIfTitleIsReady(page);
    await expect(page.locator('#game[data-ready=true]')).toBeVisible();
  } finally {
    release();
  }
});
test('a failed engine download offers a working retry', async ({page})=>{
  let failed=false;
  await page.route(mainChunk, async route=>{
    if (failed) await route.continue();
    else {
      failed=true;
      await route.abort('failed');
    }
  });
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await waitForEngineRequest(page,()=>failed);
  await expect(page.locator('#loading')).toBeVisible();
  await expect(page.locator('#loading-retry')).toBeVisible({timeout:15000});
  await expect(page.locator('#loading-retry')).toBeEnabled();
  await page.locator('#loading-retry').click();
  await expect(page.locator('#menu-start')).toBeVisible({timeout:25000});
  await startIfTitleIsReady(page);
  await expect(page.locator('#game[data-ready=true]')).toBeVisible({timeout:25000});
  await expect(page.locator('#roll')).toBeEnabled();
});

test('the HTML shell can recover even when its entry script fails', async ({page})=>{
  let failed=false;
  await page.route(/\/assets\/game-[^/]+\.js(?:\?.*)?$/, async route=>{
    if (failed) await route.continue();
    else {
      failed=true;
      await route.abort('failed');
    }
  });
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('#loading')).toBeVisible();
  await expect(page.locator('#loading-retry')).toBeVisible({timeout:12000});
  expect(failed).toBe(true);
  await page.locator('#loading-retry').click();
  await expect(page.locator('#menu-start')).toBeEnabled({timeout:25000});
});
