import { expect, test } from '@playwright/test';

test('introduces Wayne and links to independent projects', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Hi, I’m Wayne.',
  );
  await expect(
    page.getByRole('link', { name: /Wayne’s Desk/ }),
  ).toHaveAttribute('href', 'https://rcyw.github.io/desk/');
  await expect(page.getByRole('link', { name: /cofy-x/ })).toHaveAttribute(
    'href',
    'https://github.com/cofy-x',
  );
  expect(
    await page
      .locator('img')
      .evaluate(
        (img) =>
          img instanceof HTMLImageElement &&
          img.complete &&
          img.naturalWidth > 0,
      ),
  ).toBe(true);
});
