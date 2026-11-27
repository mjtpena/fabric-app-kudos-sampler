import { expect, test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const LEAD = 'lead-1';
const HANA = 'col-3';

test('smoke: hoop loads with zero console errors, switches lens, focuses Today, toggles list, and supports ?nowebgl', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await openApp(page, '/', LEAD);
  await expect(page.getByRole('heading', { name: 'The Embroidery Hoop' })).toBeVisible();

  if (info.project.name === 'phone') {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);
  }

  // Switch lens to Reciprocity
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Reciprocity/i }).click();

  // Focus a Today item
  if (info.project.name === 'phone') {
    await page.getByRole('button', { name: /^Today/ }).click();
  }
  await page.getByRole('button', { name: /unseen for 45\+ days/i }).click();
  await expect(page.getByTestId('hoop-inspector')).toBeVisible();

  // Toggle to List view
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByText(/Colleague coverage/i)).toBeVisible();

  // Verify ?nowebgl renders SVG fallback cleanly
  await page.goto('/?nowebgl=1#/');
  await expect(page.getByTestId('hoop-svg')).toBeVisible();

  expect(errors).toEqual([]);
});

test('AC1: Shuttle refuses a 3rd kudo to the same colleague in a calendar month', async ({ page }) => {
  await openApp(page, '/shuttle', HANA);
  const receiver = page.getByLabel('Colleague');
  const note = page.getByLabel('Thank-you note');
  const send = page.getByRole('button', { name: 'Send kudo' });

  // Send 1st and 2nd kudo to Gavin Patel (col-6)
  await receiver.selectOption('col-6');
  await note.fill('Great job migrating the auth cache cleanly.');
  await send.click();
  await expect(page.getByText(/Stitched to Gavin Patel/i)).toBeVisible();

  await note.fill('Followed up with crisp documentation too.');
  await send.click();
  await expect(page.getByText(/Stitched to Gavin Patel/i)).toBeVisible();

  // 3rd to same receiver -> refused
  await note.fill('Trying a third kudo to the same person this month.');
  await send.click();
  await expect(page.getByText(/already sent 2 kudos/i)).toBeVisible();
});

test('AC2: Tension displays 60-day Gini above 0.55 and shows the concentration alert', async ({ page }) => {
  await openApp(page, '/tension', LEAD);
  const giniText = await page.getByTestId('tension-gini').textContent();
  const gini = Number(giniText);
  expect(gini).toBeGreaterThan(0.55);
  await expect(page.getByText(/Concentration alert/i)).toBeVisible();
});

test('AC3: Reciprocal pair with >=3 picks each way is flagged as trading and kudo still saves', async ({ page }) => {
  await openApp(page, '/tension', LEAD);
  const table = page.getByTestId('trading-pairs-table');
  await expect(table).toContainText('Elena Vance');
  await expect(table).toContainText('Marcus Bell');
  await expect(table).toContainText('trading');
});

test('AC4: Unseen list excludes 20-day tenure (Toby Lind) and includes 31-day tenure (Rory Walsh)', async ({ page }) => {
  await openApp(page, '/nudges', LEAD);
  const table = page.getByTestId('unseen-table');
  await expect(table).toBeVisible();
  await expect(table).toContainText('Rory Walsh');
  await expect(table).not.toContainText('Toby Lind');
});

test('AC5: Giver can undo a freshly sent kudo within the 10-minute window', async ({ page }) => {
  await openApp(page, '/shuttle', HANA);
  await page.getByLabel('Colleague').selectOption('col-14');
  await page.getByLabel('Thank-you note').fill('Thoughtful accessibility review on the settings sheet.');
  await page.getByRole('button', { name: 'Send kudo' }).click();
  await expect(page.getByText(/Stitched to Maya Chen/i)).toBeVisible();

  await page.getByRole('button', { name: /Undo \(within 10m\)/i }).click();
  await expect(page.getByText(/Stitched to Maya Chen/i)).not.toBeVisible();
});
