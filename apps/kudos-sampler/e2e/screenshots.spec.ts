/**
 * Captures 6 high-signal screenshots in docs/redesign/.
 * Run: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
 */
import { test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const LEAD = 'lead-1';

async function dismissBanner(page: import('@playwright/test').Page) {
  await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
}

test.describe('light', () => {
  test.use({ colorScheme: 'light' });

  test('stage light', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots.');
    const phone = info.project.name === 'phone';
    await openApp(page, '/', LEAD);
    await dismissBanner(page);
    await page.waitForTimeout(800);
    await page.screenshot({
      path: `docs/redesign/${phone ? 'phone-light-stage' : 'desktop-light-stage'}.png`,
    });
  });

  test('desktop lens + today focus', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS || info.project.name === 'phone', 'Desktop-only shot');
    await openApp(page, '/', LEAD);
    await dismissBanner(page);
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Reciprocity/i }).click();
    await page.getByRole('button', { name: /Trading pair/i }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'docs/redesign/desktop-lens.png' });
  });

  test('desktop tool (tension)', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS || info.project.name === 'phone', 'Desktop-only shot');
    await openApp(page, '/tension', LEAD);
    await dismissBanner(page);
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'docs/redesign/desktop-tool.png' });
  });
});

test.describe('dark', () => {
  test.use({ colorScheme: 'dark' });

  test('stage dark', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots.');
    const phone = info.project.name === 'phone';
    await openApp(page, '/', LEAD);
    await dismissBanner(page);
    await page.waitForTimeout(800);
    await page.screenshot({
      path: `docs/redesign/${phone ? 'phone-dark-stage' : 'desktop-dark-stage'}.png`,
    });
  });
});
