import {expect,test} from '@playwright/test';
test('Codex searches by name and distinguishes current content', async ({page}) => {
  await page.goto('/codex.html');
  await expect(page.getByRole('heading',{name:'Field Codex'})).toBeVisible();
  await page.getByRole('combobox',{name:'Category'}).selectOption('Bosses');
  await page.getByRole('searchbox',{name:'Search'}).fill('Dampener');
  await expect(page.getByRole('heading',{name:'The Dampener'})).toBeVisible();
  await expect(page.getByText('Playable now',{exact:true}).last()).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('1 of 96 entries');
  await page.getByText('Counterplay',{exact:true}).click();
  await expect(page.locator('details')).toHaveAttribute('open','');
  await page.getByRole('searchbox',{name:'Search'}).fill('gravity');
  await expect(page.getByRole('heading',{name:'Gravity Flip',exact:false})).toBeVisible();
  await page.getByRole('checkbox',{name:'Playable now'}).check();
  await expect(page.getByRole('status')).toHaveText(/No matching entries/);
});
