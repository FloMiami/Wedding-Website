import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const content = JSON.parse(await readFile(new URL('../content/wedding.json', import.meta.url), 'utf8'));

const coreSections = [
  'story', 'details', 'schedule', 'gallery', 'travel', 'faq', 'rsvp',
];

test('the production site loads its own assets and has valid internal navigation', async ({ page }) => {
  const runtimeErrors = [];
  const unavailable = [];

  page.on('pageerror', error => runtimeErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') runtimeErrors.push(message.text());
  });
  page.on('requestfailed', request => unavailable.push(request.url()));
  page.on('response', response => {
    if (!response.ok() && response.status() !== 304) unavailable.push(response.url());
  });

  const response = await page.goto('./');
  expect(response.ok()).toBe(true);
  for (const name of content.couple) {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(name);
  }
  await expect(page.locator('main')).toBeVisible();
  for (const section of coreSections) {
    await expect(page.locator(`#${section}`)).toBeVisible();
  }

  const invalidTargets = await page.locator('a[href^="#"]').evaluateAll(links =>
    links.map(link => link.hash)
      .filter(hash => !hash || !document.getElementById(decodeURIComponent(hash.slice(1)))),
  );
  expect(invalidTargets).toEqual([]);

  const stylesheetUrls = await page.locator('link[rel="stylesheet"]').evaluateAll(
    links => links.map(link => link.href),
  );
  expect(stylesheetUrls.length).toBeGreaterThan(0);
  const origin = new URL(response.url()).origin;
  expect(stylesheetUrls.every(url => url.startsWith(`${origin}/Wedding-Website/`))).toBe(true);
  for (const url of stylesheetUrls) {
    const stylesheet = await page.request.get(url);
    expect(stylesheet.ok()).toBe(true);
    expect(stylesheet.headers()['content-type']).toContain('text/css');
  }

  const images = page.locator('main img[src]');
  expect(await images.count()).toBeGreaterThan(0);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
    expect(await image.evaluate(element => element.currentSrc)).toMatch(/\/Wedding-Website\//);
  }
  expect(runtimeErrors).toEqual([]);
  expect(unavailable).toEqual([]);
});

for (const viewport of [
  { name: 'narrow phone', width: 320, height: 780 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
]) {
  test(`${viewport.name} has no horizontal page overflow`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      viewport.width,
    );
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
}

test('a phone guest can open navigation and reach wedding information', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: /menu/i });
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.locator('nav a[href="#details"]').click();
  await expect(page).toHaveURL(/#details$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#details')).toBeVisible();
});

test('a keyboard guest can open and dismiss a gallery image and keep their place', async ({ page }) => {
  await page.goto('./');
  const photos = page.getByRole('link', { name: /view photo/i });
  const photo = photos.first();
  await photo.focus();
  await page.keyboard.press('Enter');
  const gallery = page.getByRole('dialog', { name: /photo gallery/i });
  await expect(gallery).toBeVisible();
  await expect(gallery.getByRole('button', { name: /close photo/i })).toBeVisible();
  const currentImage = gallery.locator('img');
  await expect.poll(() => currentImage.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  const originalPhoto = await currentImage.getAttribute('src');
  if (await photos.count() > 1) {
    await gallery.getByRole('button', { name: /next/i }).click();
    await expect(currentImage).not.toHaveAttribute('src', originalPhoto);
    await gallery.getByRole('button', { name: /previous/i }).click();
    await expect(currentImage).toHaveAttribute('src', originalPhoto);
  }
  await page.keyboard.press('Escape');
  await expect(gallery).toBeHidden();
  await expect(photo).toBeFocused();
});

test('FAQ answers open and RSVP shows its configured availability', async ({ page }) => {
  await page.goto('./');
  const question = page.locator('#faq details').first();
  await expect(question).not.toHaveAttribute('open');
  await question.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(question).toHaveAttribute('open', '');
  const rsvp = page.locator('#rsvp');
  if (content.rsvp.providerUrl && !content.sample) {
    const providerLink = rsvp.getByRole('link', { name: /rsvp/i });
    await expect(providerLink).toHaveAttribute('href', content.rsvp.providerUrl);
  } else {
    await expect(rsvp.getByText(/RSVP is not open yet/i)).toBeVisible();
  }
  await expect(rsvp.locator('form, input, textarea, select')).toHaveCount(0);
});

test('automated WCAG checks pass on the page and open gallery', async ({ page }) => {
  await page.goto('./');
  const standard = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
  const initial = await new AxeBuilder({ page }).withTags(standard).analyze();
  expect(initial.violations).toEqual([]);

  await page.getByRole('link', { name: /view photo/i }).first().click();
  const gallery = await new AxeBuilder({ page }).withTags(standard).analyze();
  expect(gallery.violations).toEqual([]);
});

test('keyboard skip navigation and reduced motion remain available', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const skipLink = page.getByRole('link', { name: /skip to/i });
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  const focusStyle = await skipLink.evaluate(link => {
    const style = getComputedStyle(link);
    return {
      outline: style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) > 0,
      shadow: style.boxShadow !== 'none',
    };
  });
  expect(focusStyle.outline || focusStyle.shadow).toBe(true);
  await page.keyboard.press('Enter');
  const target = await skipLink.getAttribute('href');
  expect(new URL(page.url()).hash).toBe(target);
  await expect(page.locator(`main${target}`)).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
});
