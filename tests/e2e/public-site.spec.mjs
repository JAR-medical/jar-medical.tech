import { test, expect } from './fixtures.mjs';

const pages = ['index.html', 'krankenhaus.html', 'pflegedienst.html', 'katastrophenschutz.html', 'rettungsdienst.html', 'modell-testen.html', 'mitmachen-aufnahme.html', 'impressum.html', 'datenschutz.html', 'nutzungsbedingungen.html'];

for (const filename of pages) {
  test(`public ${filename} opens without a password`, async ({ page, baseURL }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    const response = await page.goto(`${baseURL}/${filename}`);
    expect(response.status()).toBe(200);
    await expect(page.locator('main h1').first()).toBeVisible();
    // No visible password field on load: that is what the old preview gate showed.
    // modell-testen.html has an account dialog with a password field, but the dialog
    // stays closed until someone asks for an account, so it does not count.
    await expect(page.locator('input[type="password"]:visible')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('preview redirects retain query parameters and anchors', async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/website-preview/index.html?source=preview#kontakt`);
  await expect(page).toHaveURL(`${baseURL}/?source=preview#kontakt`);
  await page.goto(`${baseURL}/website-preview/pflegedienst.html?source=preview#main`);
  await expect(page).toHaveURL(`${baseURL}/pflegedienst.html?source=preview#main`);
  await expect(page.locator('main h1').first()).toBeVisible();
});

// Die Startseite (seit 05.12.2026) und die Einsatzgebiets-Unterseiten (seit 08.12.2026, Clinical Grid) sind
// deutsch-only und haben den neuen Kopfbereich ohne Sprachumschalter. Sprachumschalter und altes Burger-Menue
// traegt noch das Impressum; dort wird die Mechanik geprueft, das neue Kopf-Menue auf einer Unterseite.
test('mobile navigation and the public language switch work', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/impressum.html`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.locator('.langswitch__btn').click();
  await page.locator('[data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('[data-langlabel]')).toHaveText('EN');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const burger = page.locator('.nav__burger');
  await burger.click();
  await expect(burger).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#navLinks a[href="pflegedienst.html"]').click();
  await expect(page).toHaveURL(`${baseURL}/pflegedienst.html`);
  await expect(page.locator('main h1').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('the mobile menu of the new subpage header opens', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/pflegedienst.html`);
  await expect(page.locator('.kopf__logo').first()).toBeVisible();
  const burger = page.locator('.kopf__burger');
  await burger.click();
  await expect(burger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#kopfLinks a').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('the root and preview fallback remain readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.goto(`${baseURL}/website-preview/index.html`);
  await expect(page).toHaveURL(`${baseURL}/`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await context.close();
});
