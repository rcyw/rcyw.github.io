import { expect, test } from '@playwright/test';

test('opens Platinum 9 desktop with Wayne intro and independent project links', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Hi, I’m Wayne.',
  );
  await expect(
    page.getByRole('link', { name: /Wayne’s Desk/ }),
  ).toHaveAttribute('href', 'https://me.rcyw.fun/desk/');
  await expect(page.getByRole('link', { name: /cofy-x/ })).toHaveAttribute(
    'href',
    'https://github.com/cofy-x',
  );
  await expect(page.getByRole('link', { name: /@rcyw/ })).toHaveAttribute(
    'href',
    'https://github.com/rcyw',
  );
  expect(
    await page
      .locator('.project-thumb')
      .evaluate(
        (img) =>
          img instanceof HTMLImageElement &&
          img.complete &&
          img.naturalWidth > 0,
      ),
  ).toBe(true);
});

test('navigates Finder, edits files in SimpleText, and switches wallpaper', async ({
  page,
}) => {
  await page.goto('/');

  // Open Wayne HD (Finder) from Welcome window
  await page
    .locator('.welcome-app')
    .getByRole('button', { name: /Wayne HD/ })
    .click();
  await expect(page.locator('.finder-path')).toHaveText('/home/wayne');
  await expect(
    page.locator('.finder-app').getByRole('button', { name: 'README.md' }),
  ).toBeVisible();

  // Navigate into projects/ and open waynes-desk.md (defaults to Markdown preview)
  await page
    .locator('.finder-app')
    .getByRole('button', { name: 'projects' })
    .dblclick();
  await expect(page.locator('.finder-path')).toHaveText('/home/wayne/projects');
  await page
    .locator('.finder-app')
    .getByRole('button', { name: 'waynes-desk.md' })
    .dblclick();
  await expect(page.locator('.md-preview h1')).toHaveText("Wayne's Desk");
  await expect(
    page
      .locator('.md-preview')
      .getByRole('link', { name: 'https://me.rcyw.fun/desk/' }),
  ).toHaveAttribute('href', 'https://me.rcyw.fun/desk/');

  // Switch to Edit mode and back to Preview
  await page
    .locator('.notes-app')
    .getByRole('button', { name: 'Edit' })
    .click();
  await expect(page.locator('.notes-editor')).toContainText(
    'https://me.rcyw.fun/desk/',
  );
  await page
    .locator('.notes-app')
    .getByRole('button', { name: 'Preview' })
    .click();
  await expect(page.locator('.md-preview')).toBeVisible();

  // Switch desktop wallpaper via Appearance (from Control Strip or Welcome)
  await page
    .locator('.p9-control-strip')
    .getByRole('button', { name: 'Open Welcome — Wayne (@rcyw)' })
    .click();
  await page
    .locator('.welcome-app')
    .getByRole('button', { name: /Appearance/ })
    .click();
  await page.getByRole('button', { name: 'Bondi Blue' }).click();
  await expect(page.locator('.p9-desktop')).toHaveClass(/p9-wallpaper-bondi/);

  // Persists across reload
  await page.reload();
  await expect(page.locator('.p9-desktop')).toHaveClass(/p9-wallpaper-bondi/);
});

test('opens Terminal, runs host commands, and syncs /home/wayne live with Finder', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page
    .locator('.welcome-app')
    .getByRole('button', { name: 'Open Terminal' })
    .click();
  await expect(page.locator('.terminal-app')).toBeVisible();

  // Wait until either real Alpine Linux or Lite Shell finishes initializing.
  const wallpaperChip = page.getByRole('button', { name: 'wallpaper bondi' });
  await expect(wallpaperChip).toBeEnabled({ timeout: 30_000 });

  // Verify terminal mode: mobile touch defaults to Lite Shell; desktop Chromium boots Alpine Linux.
  const statusText = await page
    .locator('.terminal-app .p9-status')
    .textContent();
  if (testInfo.project.name === 'touch') {
    expect(statusText).toContain('Lite Shell');
  } else {
    expect(statusText).toContain('Alpine Linux');
    expect(statusText).toContain('IDB disk');
    expect(statusText).toContain('fetchRoutes');
  }

  // Trigger wallpaper host command from inside Terminal and verify desktop reacts!
  await wallpaperChip.click();
  await expect(page.locator('.p9-desktop')).toHaveClass(/p9-wallpaper-bondi/, {
    timeout: 15_000,
  });

  // Create a file in /home/wayne from Terminal and verify Finder reflects it live!
  await page.locator('.terminal-screen').click();
  await page.keyboard.type(
    'echo "synced-from-shell" > /home/wayne/hello-test.txt',
  );
  await page.keyboard.press('Enter');

  // On desktop Alpine Linux, also verify real Linux TCP/IP fetchRoutes & persistent rootfs overlay across reboot.
  if (testInfo.project.name !== 'touch') {
    await page.keyboard.type(
      'wget -qO /home/wayne/site-check.html http://me.rcyw.fun/ && grep -q "me.rcyw.fun" /home/wayne/site-check.html && echo "persisted-root" > /var/tmp/persist.txt && sync && echo "ready" > /home/wayne/persist-ready.txt',
    );
    await page.keyboard.press('Enter');
  }

  await page
    .locator('.p9-control-strip')
    .getByRole('button', { name: 'Open Wayne HD' })
    .click();
  await expect(
    page.locator('.finder-app').getByRole('button', { name: 'hello-test.txt' }),
  ).toBeVisible({ timeout: 15_000 });

  if (testInfo.project.name !== 'touch') {
    await expect(
      page
        .locator('.finder-app')
        .getByRole('button', { name: 'site-check.html' }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page
        .locator('.finder-app')
        .getByRole('button', { name: 'persist-ready.txt' }),
    ).toBeVisible({ timeout: 15_000 });

    // Reboot Linux and confirm /var/tmp/persist.txt survived on the IndexedDB overlay disk.
    await page
      .locator('.p9-control-strip')
      .getByRole('button', { name: 'Open Terminal' })
      .click();
    await page
      .locator('.terminal-app')
      .getByRole('button', { name: 'Reboot' })
      .click();
    await expect(wallpaperChip).toBeDisabled({ timeout: 5_000 });
    await expect(wallpaperChip).toBeEnabled({ timeout: 30_000 });
    await page.locator('.terminal-screen').click();
    await page.keyboard.type(
      'grep -q "persisted-root" /var/tmp/persist.txt && cp /var/tmp/persist.txt /home/wayne/after-reboot.txt',
    );
    await page.keyboard.press('Enter');

    await page
      .locator('.p9-control-strip')
      .getByRole('button', { name: 'Open Wayne HD' })
      .click();
    await expect(
      page
        .locator('.finder-app')
        .getByRole('button', { name: 'after-reboot.txt' }),
    ).toBeVisible({ timeout: 15_000 });
  }
});

test('opens About This Computer and displays credits dialog', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .locator('.welcome-app')
    .getByRole('button', { name: /About This Computer/ })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Wayne’s Computer' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Credits' }).click();
  await expect(page.getByText('Open-Source Credits')).toBeVisible();
  await page.getByRole('button', { name: 'OK' }).click();
});

test('opens desktop icon by double-tap on touch and double-click on desktop', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Close Welcome — Wayne (@rcyw)' })
    .click();

  const hdIcon = page
    .getByRole('group', { name: 'Desktop icons' })
    .getByRole('button', { name: 'Wayne HD' });

  if (testInfo.project.name === 'touch') {
    await hdIcon.tap();
    await hdIcon.tap();
  } else {
    await hdIcon.dblclick();
  }

  await expect(page.locator('.finder-path')).toHaveText('/home/wayne');
});
