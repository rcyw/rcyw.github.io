import { expect, test, type Page } from '@playwright/test';
import { projectGroups } from '../src/apps/cofy-x/projects';

const orgUrl = 'https://github.com/cofy-x';
const entry = (page: Page) =>
  page.locator('.welcome-app').getByRole('button', { name: /cofy-x/ });
const windowFor = (page: Page) =>
  page.getByRole('region', { name: 'cofy-x', exact: true });

test.describe('static homepage', () => {
  test.use({ javaScriptEnabled: false });

  test('cofy-x stays accessible without the desktop or a second catalog', async ({
    page,
    hasTouch,
  }) => {
    if (hasTouch) await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    // Check before any action that could scroll a hidden fallback into view.
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    const org = page.getByRole('link', { name: 'cofy-x', exact: true });
    await expect(org).toBeInViewport();
    await expect(org).toHaveAttribute('href', orgUrl);
    await expect(page.locator('a[href*="cofy-x"]')).toHaveCount(1);
  });
});

test('cofy-x loads all groups and pixel icons on demand without previews', async ({
  page,
  hasTouch,
}) => {
  if (hasTouch) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await expect(entry(page)).toBeVisible();
  const origin = new URL(page.url()).origin;
  const unexpected: string[] = [];
  page.on('request', (request) => {
    if (
      request.resourceType() === 'image' ||
      new URL(request.url()).origin !== origin
    )
      unexpected.push(request.url());
  });
  if (hasTouch) await entry(page).tap();
  else await entry(page).press('Enter');

  const win = windowFor(page);
  for (const group of projectGroups) {
    const rows = win
      .getByRole('list', { name: group.title, exact: true })
      .getByRole('listitem');
    await expect(rows).toHaveCount(group.projects.length);
    for (const [index, { title, repo, href }] of group.projects.entries()) {
      const row = rows.nth(index);
      const link = row.locator('.cofy-link');
      await expect(link).toContainText(title);
      await expect(link.locator('svg')).toBeVisible();
      await expect(link).toHaveAttribute('href', href);
      await expect(
        row.getByRole('link', { name: `Source for ${title}`, exact: true }),
      ).toHaveAttribute('href', `${orgUrl}/${repo}`);
    }
  }
  await expect(win.locator('img, svg image')).toHaveCount(0);
  for (const link of await win.getByRole('link').all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport({ ratio: 1 });
  }
  const list = win.locator('.cofy-projects');
  expect(await list.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  expect(unexpected).toEqual([]);
});

test('cofy-x keeps keyboard access to GitHub if the catalog fails to load', async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requested = false;
  await page.route('**/assets/projects-*.js', async (route) => {
    requested = true;
    await gate;
    await route.abort();
  });
  const win = windowFor(page);
  const github = win.getByRole('link', { name: 'cofy-x on GitHub' });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(entry(page)).toBeVisible();
    expect(requested).toBe(false);
    await entry(page).press('Enter');
    await expect(win.getByRole('heading')).toBeFocused();
    await expect(win.getByRole('status')).toContainText('Loading');
    await page.keyboard.press('Tab');
    await expect(github).toBeFocused();
  } finally {
    release();
  }
  await expect(win.getByRole('status')).toContainText('GitHub');
  await expect(github).toBeFocused();
  await expect(github).toHaveAttribute('href', orgUrl);
});

test('Welcome and the desktop share the cofy-x window and preserve reading position', async ({
  page,
  hasTouch,
}) => {
  if (hasTouch) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  if (hasTouch) await entry(page).tap();
  else await entry(page).press('Enter');
  const win = windowFor(page);
  const list = win.locator('.cofy-projects');
  const demos = list.getByRole('list', { name: 'Live Demos' });
  const tools = list.getByRole('list', { name: 'Developer Tools' });
  const firstRow = demos.getByRole('listitem').first();
  await expect(firstRow).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const height = await firstRow.evaluate((row) => row.clientHeight);
  const toggle = list.locator('summary').filter({ hasText: 'Developer Tools' });
  if (hasTouch) await toggle.tap();
  else await toggle.press('Space');
  await expect(tools).toBeHidden();
  expect(await firstRow.evaluate((row) => row.clientHeight)).toBe(height);
  if (hasTouch) await toggle.tap();
  else await toggle.press('Enter');
  await expect(tools).toBeVisible();

  if (hasTouch) await page.setViewportSize({ width: 568, height: 320 });
  const last = list.getByRole('link').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  const position = await list.evaluate((el) => el.scrollTop);
  if (hasTouch) expect(position).toBeGreaterThan(0);
  await win.getByRole('button', { name: 'Collapse cofy-x' }).click();
  await expect(list).toBeHidden();
  const popups: Page[] = [];
  page.on('popup', (popup) => popups.push(popup));
  const icon = page
    .getByRole('group', { name: 'Desktop icons' })
    .getByRole('button', { name: 'cofy-x' });
  if (hasTouch) {
    await icon.tap();
    await icon.tap();
  } else await icon.dblclick();
  await expect(win).toHaveCount(1);
  await expect(win.getByRole('heading')).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await list.evaluate((el) => el.scrollTop)).toBe(position);
  await win.getByRole('button', { name: 'Close cofy-x' }).click();
  expect(popups).toHaveLength(0);
  await expect(win).toHaveCount(0);
  await expect(entry(page)).toBeVisible();
});
