import { expect, test } from '@playwright/test';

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
