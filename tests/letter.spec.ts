import { expect, test } from '@playwright/test';

test('the engraving opens a single letter with three photographs on demand', async ({
  page,
  hasTouch,
}) => {
  if (hasTouch) await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const photos: string[] = [];
  const letters: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.jpg')) photos.push(request.url());
    if (request.url().endsWith('.txt')) letters.push(request.url());
  });
  await page.goto('/');
  const scene = page.locator(
    hasTouch ? '.welcome-picture .p9-twilight' : '.p9-desktop > .p9-twilight',
  );
  const mark = scene.locator('.twilight-engraving');
  await expect(mark).toBeInViewport({ ratio: 1 });
  const paper = page.getByRole('article', { name: '给居居' });
  await expect(paper).toHaveCount(0);
  expect(photos).toHaveLength(0);
  expect(letters).toHaveLength(0);

  // Hit the visible lettering itself, even in a cropped Welcome picture.
  const rect = (await mark.boundingBox())!;
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  if (hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(paper).toBeVisible();
  if (!hasTouch) await page.mouse.click(x, y);
  await expect(paper).toHaveCount(1);
  expect(letters).toHaveLength(1);

  const prints = paper.getByRole('button', { name: /放大照片/ });
  await expect(prints).toHaveCount(3);
  await paper.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(paper.locator('figcaption')).toBeInViewport();
  const position = await paper.evaluate((el) => el.scrollTop);
  if (hasTouch) await prints.first().tap();
  else await prints.first().click();

  const viewer = page.getByRole('dialog', { name: '居居的照片' });
  for (const title of ['小时候', '最后一间出租屋', '我们自己的家']) {
    await expect(viewer).toContainText(title);
    const image = viewer.getByRole('img');
    await expect(image).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    if (hasTouch) await viewer.getByRole('button', { name: '下一张' }).tap();
    else await page.keyboard.press('ArrowRight');
  }
  await expect(viewer).toContainText('小时候');
  if (hasTouch) await viewer.getByRole('button', { name: '关闭照片' }).tap();
  else await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(prints.first()).toBeFocused();
  expect(await paper.evaluate((el) => el.scrollTop)).toBe(position);
  expect(new Set(photos).size).toBe(3);

  if (hasTouch) {
    await prints.last().tap();
    await page.setViewportSize({ width: 812, height: 375 });
    await expect(viewer).toContainText('我们自己的家');
    await expect(viewer.getByRole('img')).toBeInViewport({ ratio: 1 });
    await viewer.getByRole('button', { name: '关闭照片' }).tap();
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(paper.locator('figcaption')).toBeInViewport();
    await expect(prints.last()).toBeInViewport();
  }

  await page.reload();
  await expect(page.locator('.welcome-app')).toBeVisible();
  await expect(paper).toHaveCount(0);
});

test('the desktop engraving is keyboard accessible without a Welcome window', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('[data-app-id="welcome"] .p9-close').click();
  const stone = page.getByRole('button', { name: /juju/ });
  await stone.press('Enter');
  const paper = page.getByRole('article', { name: '给居居' });
  await expect(paper).toBeFocused();
  if (await stone.isVisible()) {
    await stone.press('Enter');
    await expect(paper).toBeFocused();
  }
  await page.locator('[data-app-id="letter"] .p9-shade').click();
  await stone.press('Enter');
  await expect(paper).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect
    .poll(() => paper.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
  await page.locator('[data-app-id="letter"] .p9-close').click();
  await expect(paper).toHaveCount(0);
  await expect(stone).toBeVisible();
});

test('a failed letter download leaves the desktop usable', async ({ page }) => {
  await page.route('**/assets/letter-*.txt', (route) => route.abort(), {
    times: 1,
  });
  await page.goto('/');
  await page.locator('[data-app-id="welcome"] .p9-close').click();
  await page.getByRole('button', { name: /juju/ }).click();
  const win = page.locator('[data-app-id="letter"]');
  await expect(win.getByRole('alert')).toContainText('Check your connection');
  await win.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByRole('article', { name: '给居居' })).toBeFocused();
  await win.locator('.p9-close').click();
  await expect(win).toHaveCount(0);
  await expect(page.getByRole('button', { name: /juju/ })).toBeVisible();
});

test('a missing photo can be retried without leaving the letter', async ({
  page,
}) => {
  await page.route('**/assets/home-*.jpg', (route) => route.abort());
  await page.goto('/');
  await page.locator('[data-app-id="welcome"] .p9-close').click();
  await page.getByRole('button', { name: /juju/ }).click();
  const print = page.getByRole('button', { name: /放大照片 · 我们自己的家/ });
  await print.scrollIntoViewIfNeeded();
  await expect(print).toContainText('我们自己的家');
  await print.click();
  const viewer = page.getByRole('dialog', { name: '居居的照片' });
  await expect(viewer.getByRole('alert')).toBeVisible();
  await page.unrouteAll();
  await viewer.getByRole('button', { name: '重新加载照片' }).click();
  await expect
    .poll(() =>
      viewer
        .locator('img')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(print.getByRole('img')).toBeInViewport();
});
