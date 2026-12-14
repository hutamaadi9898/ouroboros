import {expect,test} from '@playwright/test';
test('Codex searches by name and distinguishes current content', async ({page}) => {
  await page.goto('/codex.html');
  await expect(page.getByRole('heading',{name:'Field Codex'})).toBeVisible();
  await expect(page.locator('#cards article').first().getByText('Playable now',{exact:true})).toBeVisible();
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

test('playable dice and bosses use the edition art',async ({page})=>{
  await page.goto('/codex.html');
  await page.getByRole('combobox',{name:'Category'}).selectOption('Dice');
  await page.getByRole('checkbox',{name:'Playable now'}).check();
  await expect(page.getByRole('status')).toHaveText('3 of 96 entries');
  for(const file of ['die-standard','die-evens','die-odds']){
    const image=page.locator('img[src$="/'+file+'.svg"]');
    await expect(image).toBeVisible();
    await expect.poll(()=>image.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
  }
});

test('unimplemented dice show original art without being marked playable',async ({page})=>{
  await page.goto('/codex.html');
  await page.getByRole('combobox',{name:'Category'}).selectOption('Dice');
  await expect(page.getByRole('status')).toHaveText('18 of 96 entries');
  const card=page.locator('article').filter({has:page.locator('img[src$="/die-quantum.svg"]')});
  await expect(card.getByText('Design catalog')).toBeVisible();
  await card.locator('img').scrollIntoViewIfNeeded();
  await expect.poll(()=>card.locator('img').evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
});

test('Shifting Table bosses are visible with playable art and specific counterplay',async ({page})=>{
  await page.goto('/codex.html');
  await page.getByRole('combobox',{name:'Category'}).selectOption('Bosses');
  await page.getByRole('checkbox',{name:'Playable now'}).check();
  for(const [id,hint] of [['short-fuse','four rolls'],['quicksand','halves empty landings']]){
    const art=page.locator('img[src$="/boss-'+id+'.svg"]');
    const card=page.locator('article').filter({has:art});
    await art.scrollIntoViewIfNeeded();
    await expect.poll(()=>art.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
    await card.getByText('Counterplay',{exact:true}).click();
    await expect(card.getByText(new RegExp(hint))).toBeVisible();
  }
});
