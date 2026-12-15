import { expect, test } from '@playwright/test';

test('Welcome and README link to the standalone experience page', async ({
  page,
}) => {
  await page.goto('/');
  const experience = page.getByRole('link', { name: 'Experience' });
  await expect(experience).toHaveAttribute('href', '/experience/');
  await experience.click();
  await expect(page).toHaveURL('/experience/');
  await expect(page.getByRole('heading', { name: 'Wayne' })).toBeVisible();
  await page.getByRole('link', { name: '中文' }).click();
  await expect(page).toHaveURL('/experience/zh/');
  await expect(page.getByRole('heading', { name: '工作经历' })).toBeVisible();
  await page.getByRole('link', { name: '关闭并返回桌面' }).click();
  await page
    .locator('.welcome-app')
    .getByRole('button', { name: 'README' })
    .click();
  await expect(
    page.locator('.md-preview a[href="/experience/"]'),
  ).toBeVisible();
});

test.describe('Chinese browser', () => {
  test.use({ locale: 'zh-CN' });

  test('Welcome opens Chinese and an explicit English link stays English', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Experience' }).click();
    await expect(page).toHaveURL('/experience/zh/');
    await page.getByRole('link', { name: 'English' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('link', { name: '← Desktop' }).click();
    await expect(page.locator('.welcome-app')).toBeVisible();
  });
});

test.describe('static experience', () => {
  test.use({ javaScriptEnabled: false });

  test('both languages work without scripts and expose the same project links', async ({
    page,
    hasTouch,
  }) => {
    if (hasTouch) await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await page.getByRole('link', { name: 'Experience' }).click();
    const links = page.locator('article a');
    const urls = await links.evaluateAll((nodes) =>
      nodes.map((a) => a.getAttribute('href')),
    );
    expect(urls).toContain('https://github.com/cofy-x/axv');
    expect(urls).toContain('https://github.com/cofy-x/dsh-console');
    expect(urls).toContain('https://me.rcyw.fun/desk/');
    for (const language of ['en', 'zh-CN']) {
      if (language === 'zh-CN')
        await page.getByRole('link', { name: '中文' }).click();
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.getByRole('article')).toBeVisible();
      await expect(page.locator('footer .motto')).toBeVisible();
      await expect(page.locator('footer')).toHaveText(
        'Code is cheap. Show me the product.',
      );
      await expect(page.locator('footer button')).toHaveCount(0);
      expect(
        await links.evaluateAll((nodes) =>
          nodes.map((a) => a.getAttribute('href')),
        ),
      ).toEqual(urls);
      // With scripts disabled Firefox can't resolve a page-owned promise.
      await expect
        .poll(() => page.evaluate(() => document.fonts.status))
        .toBe('loaded');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(page.viewportSize()!.width);
      await page.locator('footer').scrollIntoViewIfNeeded();
      await expect(page.locator('footer')).toBeInViewport({ ratio: 1 });
    }
  });
});

test('the motto plays on entry, settles, and replays without shifting the page', async ({
  page,
  hasTouch,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.goto(hasTouch ? '/experience/zh/' : '/experience/');
  const quote = page.locator('.motto-replay');
  const word = quote.locator('b');
  await expect(quote).not.toBeInViewport();
  await page.clock.runFor(5000);
  await expect(quote).not.toHaveClass(/typing/);
  await quote.scrollIntoViewIfNeeded();
  await expect(quote).toHaveClass(/typing/);
  await expect(word).toHaveText('prompt.');
  const initial = await quote.boundingBox();
  const firstLine = await quote.locator('strong').boundingBox();
  expect(Math.round(initial!.height / firstLine!.height)).toBe(2);
  await page.clock.runFor(2400);
  await expect(word).toHaveText('prototype.');
  await expect(quote).toHaveAccessibleName(/Show me the prototype\./);
  expect(await quote.boundingBox()).toEqual(initial);
  await page.clock.runFor(2600);
  await expect(quote).toHaveText('Code is cheap. Show me the product.');
  await expect(quote).not.toHaveClass(/typing/);
  expect(await quote.boundingBox()).toEqual(initial);
  await page.locator('header').scrollIntoViewIfNeeded();
  await quote.scrollIntoViewIfNeeded();
  await expect(word).toHaveText('product.');

  if (hasTouch) await quote.tap();
  else await quote.press('Enter');
  await expect(word).toHaveText('prompt.');
  await page.clock.runFor(1400);
  await expect(word).not.toHaveText('prompt.');
  const planet = page.getByRole('button', { name: 'Classic quote' });
  if (hasTouch) await planet.tap();
  else await planet.press('Space');
  await page.clock.runFor(5000);
  await expect(planet).toHaveAttribute('aria-pressed', 'true');
  await expect(quote).toHaveText('Talk is cheap. Show me the code.');
  await page.emulateMedia({ media: 'print' });
  await expect(quote).toBeHidden();
  await expect(page.locator('footer > .motto')).toBeVisible();
  await expect(page.locator('footer > .motto')).toHaveText(
    'Code is cheap. Show me the product.',
  );
  await page.emulateMedia({ media: 'screen' });
  await expect(quote).toHaveText('Talk is cheap. Show me the code.');
  await planet.click();
  await expect(quote).toHaveText('Code is cheap. Show me the product.');
});

test('reduced motion keeps the quote readable and lets clicks step through whole words', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/experience/zh/');
  const quote = page.locator('.motto-replay');
  await quote.scrollIntoViewIfNeeded();
  await expect(quote).toHaveText('Code is cheap. Show me the product.');
  for (const word of ['prompt.', 'prototype.', 'product.']) {
    await quote.click();
    await expect(quote.locator('b')).toHaveText(word);
    await expect(quote).not.toHaveClass(/typing/);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(quote).toHaveAccessibleName(/Replay animation/);
  await quote.click();
  await expect(quote).toHaveClass(/typing/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(quote).toHaveText('Code is cheap. Show me the product.');
  await expect(quote).not.toHaveClass(/typing/);
});
