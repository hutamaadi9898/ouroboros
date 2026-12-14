import { expect, test } from '@playwright/test';

for (const width of [320, 1280]) {
  test(`Circuit Lab teaches three turns and returns to title at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await page.getByRole('link', { name: 'Circuit Lab', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Circuit Lab' })).toBeVisible();
    const feedback = page.getByRole('status');

    for (const [id, best] of [['route', 0], ['nudge', 1], ['odd-tax', -1]] as const) {
      await expect(page.locator(`nav a[href="#${id}"]`)).toHaveAttribute('aria-current', 'step');
      await expect(page.locator('#diagram')).toHaveJSProperty('complete', true);
      expect(await page.locator('#diagram').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      const choice = page.locator(`button[data-nudge="${best}"]`);
      await choice.focus();
      await page.keyboard.press('Enter');
      await expect(feedback).toContainText('Best move');
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
      await expect(feedback).toContainText(/\d+ pts/);
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(feedback).toBeEmpty();
      await expect(choice).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.locator('#next').click();
    }

    await expect(page.getByRole('link', { name: 'Circuit Lab', exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
