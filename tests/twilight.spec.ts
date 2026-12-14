import { expect, test, type Page } from '@playwright/test';

function watchWallpaper(page: Page) {
  const requests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/twilight.webp')
      requests.push(url.pathname + url.search);
  });
  return requests;
}

test('Twilight starts before the app and shares one request with Welcome', async ({
  page,
}) => {
  const pictures = watchWallpaper(page);
  let startApp!: () => void;
  const gate = new Promise<void>((resolve) => {
    startApp = resolve;
  });
  await page.route('**/assets/index-*.js', async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => pictures.length).toBe(1);
    await expect(page.locator('#root')).toBeEmpty();
    await expect
      .poll(() =>
        page
          .locator('#root')
          .evaluate(
            (root) => getComputedStyle(root, '::before').backgroundImage,
          ),
      )
      .toContain('linear-gradient');
  } finally {
    startApp();
  }
  await expect(page.locator('.twilight-tail')).toBeVisible();
  await expect(page.locator('.p9-twilight-plane > img')).toHaveCount(2);
  expect(pictures).toEqual(['/twilight.webp']);
});

test('a failed preload can recover both the wallpaper and the engraving', async ({
  page,
}) => {
  const pictures = watchWallpaper(page);
  await page.route('**/twilight.webp', (route) =>
    route.abort('internetdisconnected'),
  );
  await page.goto('/');
  await expect(page.locator('.p9-twilight-plane > img.is-ready')).toHaveCount(
    2,
  );
  await expect(page.locator('.twilight-engraving')).toHaveCount(2);
  await expect(page.locator('.twilight-tail')).toBeVisible();
  expect(pictures).toEqual(['/twilight.webp', '/twilight.webp?retry']);
});

test('a different saved wallpaper skips Twilight entirely', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'rcyw.platinum.prefs.v1',
      JSON.stringify({ wallpaper: 'bondi' }),
    );
  });
  const pictures = watchWallpaper(page);
  await page.goto('/');
  await expect(page.locator('.p9-wallpaper-bondi')).toBeVisible();
  await expect(
    page.locator('link[rel="preload"][href="/twilight.webp"]'),
  ).toHaveCount(0);
  expect(pictures).toHaveLength(0);
});

test('the first screen uses Latin Inter and loads extended characters on demand', async ({
  page,
}) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font' && request.url().includes('Inter-')) {
      fonts.push(request.url());
    }
  });
  await page.goto('/');
  await expect(page.locator('.welcome-app')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(fonts).toHaveLength(2);
  expect(fonts.every((url) => url.includes('Inter-Latin-'))).toBe(true);
  await page.evaluate(async () => {
    await document.fonts.load('400 14px Inter', 'Ω');
  });
  expect(fonts.some((url) => url.includes('Inter-Regular-'))).toBe(true);
});

test('Twilight animates local details and keeps the landscape still', async ({
  page,
  hasTouch,
}) => {
  // At native scale the crop excludes the tail shadow just above the lettering.
  if (!hasTouch) await page.setViewportSize({ width: 1672, height: 941 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const scene = page.locator(
    hasTouch ? '.welcome-picture .p9-twilight' : '.p9-desktop > .p9-twilight',
  );
  await expect(scene.locator('.twilight-tail')).toBeInViewport();
  await expect(page.locator('.p9-twilight.is-animated')).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  const picture = scene.locator('img');
  const engraving = scene.locator('.twilight-engraving');
  await expect(engraving).toBeInViewport({ ratio: 1 });
  await expect(engraving.locator('title')).toHaveText('juju');
  const initial = await picture.boundingBox();

  // Sample the same two instants at any CPU speed, including on CI.
  const pose = async (ms: number) => {
    await scene.evaluate((el, time) => {
      for (const animation of el.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = time;
      }
    }, ms);
    return Promise.all(
      [
        '.twilight-tail',
        '.twilight-grass-near',
        '.twilight-star',
        '.twilight-reflection',
      ].map((selector) => scene.locator(selector).first().screenshot()),
    );
  };
  const from = await pose(0);
  const inscription = await engraving.screenshot();
  const to = await pose(2100);
  for (const [i, before] of from.entries()) {
    expect(before.equals(to[i])).toBe(false);
  }
  expect(inscription.equals(await engraving.screenshot())).toBe(true);
  expect(await picture.boundingBox()).toEqual(initial);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(
    scene.locator('.twilight-sprite, .twilight-star, .twilight-reflection'),
  ).toHaveCount(0);
  await expect(picture).toBeVisible();
  expect(
    await scene.evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  if (!hasTouch) await page.setViewportSize({ width: 1720, height: 720 });
  await expect(engraving).toBeInViewport({ ratio: 1 });
});

test('Appearance remembers the animation preference and respects Reduce Motion', async ({
  page,
  hasTouch,
}) => {
  const initialSize = page.viewportSize();
  if (hasTouch) await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page
    .locator('.welcome-app')
    .getByRole('button', { name: 'Appearance' })
    .click();
  const toggle = page.getByRole('checkbox', { name: /Animate Twilight/ });
  await expect(toggle).toBeDisabled();
  await page.evaluate(() => document.fonts.ready);
  const panel = page.locator('.settings-app > .app-pad');
  expect(await panel.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(
    0,
  );
  if (hasTouch && initialSize) await page.setViewportSize(initialSize);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await page.reload();
  await expect(toggle).not.toBeChecked();
  const close = page.locator('[data-app-id="appearance"] .p9-close');
  await close.click();
  await expect(page.locator('.welcome-app')).toBeVisible();
  await expect(
    page.locator('.twilight-sprite, .twilight-reflection'),
  ).toHaveCount(0);
  await expect(
    page.locator('.p9-desktop > .p9-twilight .twilight-engraving'),
  ).toBeVisible();

  await page
    .locator('.welcome-app')
    .getByRole('button', { name: 'Appearance' })
    .click();
  await toggle.check();
  await page.getByRole('button', { name: 'Bondi Blue' }).click();
  await expect(page.locator('.p9-twilight')).toHaveCount(0);
  await page.getByRole('button', { name: 'Twilight', exact: true }).click();
  await close.click();
  await expect(page.locator('.twilight-tail')).toBeVisible();
});
