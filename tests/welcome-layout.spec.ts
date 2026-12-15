import { expect, test, type Page } from '@playwright/test';

async function openWelcome(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  const frame = page.locator('[data-app-id="welcome"]');
  await expect(frame).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const overflowing = await frame
    .locator('.p9-window-content, .welcome-app, .welcome-body')
    .evaluateAll((panels) =>
      panels
        .filter(
          (el) =>
            el.scrollHeight > el.clientHeight ||
            el.scrollWidth > el.clientWidth,
        )
        .map((el) => el.className),
    );
  expect(overflowing, `Welcome at ${width} × ${height}`).toEqual([]);
  return frame;
}

test('Welcome keeps its links and launchers in view', async ({
  page,
  hasTouch,
}) => {
  const sizes = hasTouch
    ? [
        [390, 844],
        [320, 568],
        [568, 320],
        [640, 360],
        [667, 375],
        [844, 390],
      ]
    : [
        [1280, 800],
        [768, 1024],
      ];
  for (const [width, height] of sizes) {
    const frame = await openWelcome(page, width, height);
    const items = frame.locator(
      '.welcome-links a, a.project-row, button.welcome-dock-item, .welcome-footer button',
    );
    await expect(items).toHaveCount(10);
    for (const item of await items.all()) {
      await expect(item).toBeInViewport({ ratio: 1 });
    }
    if (width >= 600) {
      const bounds = (await frame.boundingBox())!;
      const left = await page
        .locator('.p9-desktop-icon')
        .evaluateAll((icons) =>
          Math.min(...icons.map((icon) => icon.getBoundingClientRect().left)),
        );
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(left);
    }
  }
});

test('Welcome follows the viewport until manually moved', async ({ page }) => {
  const frame = await openWelcome(page, 1280, 800);
  const initial = (await frame.boundingBox())!;
  expect(initial.x + initial.width / 2).toBeCloseTo(640, 0);
  const zoom = frame.locator('.p9-zoom');
  await zoom.click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect
    .poll(async () => (await frame.boundingBox())!.width)
    .toBeGreaterThan(1400);
  await zoom.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => frame.boundingBox()).toEqual(initial);

  await frame.locator('.p9-window-titlebar').hover();
  await page.mouse.down();
  await page.mouse.move(initial.x + initial.width / 2 - 80, initial.y + 60, {
    steps: 5,
  });
  await page.mouse.up();
  const moved = (await frame.boundingBox())!;
  expect(moved.x).toBeLessThan(initial.x);
  expect(moved.y).toBeGreaterThan(initial.y);
  await page.reload();
  await expect.poll(() => frame.boundingBox()).toEqual(moved);
});
