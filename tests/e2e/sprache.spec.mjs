// German and English, end to end: every translated page is complete in
// English, the country picks the language, and the switch in the burger menu
// changes it everywhere. Mechanism: assets/sprache.js.
import { test, expect } from './fixtures.mjs';
import { SEITEN_MIT_WOERTERBUCH, SEITEN_MIT_EIGENEM_UEBERSETZER, pfad } from '../lib/sprache.mjs';

/** Wait until assets/sprache.js has decided and shown the page. */
async function decided(page) {
  await page.waitForFunction(() => window.JAR_SPRACHE && window.JAR_SPRACHE.lang
    && !document.documentElement.classList.contains('jar-sprache-warten'));
}

for (const file of SEITEN_MIT_WOERTERBUCH) {
  test(`${file} is complete in English`, async ({ page, baseURL }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${baseURL}${pfad(file)}?lang=en`);
    await decided(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    // Every German text the page shows has an English entry. A miss means
    // someone changed German copy without updating JAR_WOERTER_EN at the end
    // of the page.
    expect(await page.evaluate(() => [...new Set(window.JAR_SPRACHE.fehlend)])).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test.describe('a visitor from Germany', () => {
  test.use({ country: 'DE', locale: 'en-US' });
  test('gets German, even with an English browser', async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/`);
    await decided(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    expect(await page.evaluate(() => localStorage.getItem('jar.sprache'))).toBeNull();
  });
});

test.describe('a visitor from Austria', () => {
  test.use({ country: 'AT', locale: 'en-GB' });
  test('gets German too', async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/team.html`);
    await decided(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  });
});

test.describe('a visitor from elsewhere', () => {
  test.use({ country: 'US', locale: 'de-DE' });
  test('gets English, even with a German browser', async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/`);
    await decided(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle(/^(?!.*Spracherkennung für)/);
  });

  test('gets English on the pages with their own translator as well', async ({ page, baseURL }) => {
    for (const file of Object.keys(SEITEN_MIT_EIGENEM_UEBERSETZER)) {
      if (/corporate\/(dashboard|course|admin)/.test(file)) continue; // sign-in only
      await page.goto(`${baseURL}${pfad(file)}`);
      await decided(page);
      await expect(page.locator('html'), file).toHaveAttribute('lang', 'en');
    }
  });
});

test('on a wide screen the burger opens the language, and the choice holds on every page', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto(`${baseURL}/`);
  await decided(page);
  await expect(page.locator('.kopf__sprache')).toBeHidden();
  const burger = page.locator('.kopf__burger');
  await expect(burger).toBeVisible();
  await burger.click();
  await expect(burger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.kopf__sprache')).toBeVisible();
  await page.locator('.kopf__sprache [data-sprache="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => localStorage.getItem('jar.sprache'))).toBe('en');

  for (const path of ['/impressum.html', '/info/', '/corporate/', '/pflege/']) {
    await page.goto(`${baseURL}${path}`);
    await decided(page);
    await expect(page.locator('html'), path).toHaveAttribute('lang', 'en');
  }

  // And back, from the menu of a page with its own translator.
  await page.goto(`${baseURL}/impressum.html`);
  await page.locator('.nav__burger').click();
  await expect(page.locator('.nav__sprache')).toBeVisible();
  await page.locator('.nav__sprache [data-sprache="de"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('main h1').first()).toHaveText('Impressum');
});

test('on a phone the language is the last block of the menu', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/team.html`);
  await decided(page);
  await expect(page.locator('[data-sprache="en"]')).toBeHidden();
  await page.locator('.kopf__burger').click();
  const english = page.locator('#kopfLinks [data-sprache="en"]');
  await expect(english).toBeVisible();
  await english.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
