import { expect, test } from '@playwright/test';

test('narrow Shifting Table keeps the action in view and discloses the final boss',async ({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await page.locator('#menu-new').click();
  await page.locator('#seed-input').fill('shift-13');
  await page.locator('#shuffle').check();
  await page.locator('#new-game .primary').click();
  await expect(page.locator('#game[data-ready=true]')).toBeVisible({timeout:25000});
  await expect(page.locator('#roll')).toBeInViewport({ratio:1});
  await expect(page.locator('#forecast')).toContainText(/Odd Tax/);
  await expect(page.locator('#total')).toHaveText('0');
});

test('skipping visible route motion keeps the same bank receipt',async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('#menu-start').click();
  await page.locator('#roll').click();
  await page.locator('#keep').click();
  await expect(page.locator('#skip')).toBeVisible();
  await page.locator('#skip').click();
  await expect(page.locator('#position')).toHaveText('28');
  await expect(page.locator('#total')).toHaveText('286');
  await expect(page.locator('#receipt')).toContainText('Last roll');
  await expect(page.locator('#receipt')).toContainText('+286');
  await page.locator('#roll').click();
  await expect(page.locator('#receipt')).toContainText('+286');
});

test('reduced motion preserves the result and receipt without a transition control',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('#menu-start').click();
  await page.locator('#roll').click();
  await page.locator('#keep').click();
  await expect(page.locator('#total')).toHaveText('286');
  await expect(page.locator('#receipt')).toContainText('+286');
  await expect(page.locator('#skip')).toHaveCount(0);
});
