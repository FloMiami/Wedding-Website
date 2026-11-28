import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const content = JSON.parse(await readFile(new URL('../content/wedding.json', import.meta.url), 'utf8'));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(date => sessionStorage.setItem(`invitation-opened:${date}`, 'yes'), content.date);
});

const coreSections = {
  story: content.story,
  details: content.details,
  schedule: content.schedule?.length,
  gallery: content.gallery?.length,
  travel: content.travel?.length || content.airports?.length || content.hotels?.length,
  faq: content.faq?.length,
  rsvp: content.rsvp,
};
const firstMenuTarget = ['details', 'story', 'schedule', 'gallery', 'travel', 'faq', 'rsvp']
  .find(id => coreSections[id]);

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
  for (const [section, configured] of Object.entries(coreSections)) {
    const landmark = page.locator(`#${section}`);
    if (configured) await expect(landmark).toBeVisible();
    else await expect(landmark).toHaveCount(0);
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
  const expectedPhotos = [content.hero, content.story?.photo, ...(content.gallery ?? [])].filter(Boolean);
  await expect(images).toHaveCount(expectedPhotos.length);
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
  test.skip(!firstMenuTarget, 'The invitation has no navigation sections');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: /menu/i });
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.locator(`nav a[href="#${firstMenuTarget}"]`).click();
  expect(new URL(page.url()).hash).toBe(`#${firstMenuTarget}`);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator(`#${firstMenuTarget}`)).toBeVisible();
});

test('a keyboard guest can open and dismiss a gallery image and keep their place', async ({ page }) => {
  test.skip(!coreSections.gallery, 'The invitation has no gallery');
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
  test.skip(!coreSections.faq && !coreSections.rsvp, 'The invitation has no FAQ or RSVP');
  if (coreSections.faq) {
    const question = page.locator('#faq details').first();
    await expect(question).not.toHaveAttribute('open');
    await question.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(question).toHaveAttribute('open', '');
  }
  if (!coreSections.rsvp) return;
  const rsvp = page.locator('#rsvp');
  if (content.rsvp.providerUrl && !content.sample) {
    const providerLink = rsvp.getByRole('link', { name: /rsvp/i });
    await expect(providerLink).toHaveAttribute('href', new URL(content.rsvp.providerUrl).href);
  } else {
    await expect(rsvp.getByText(/RSVP is not open yet/i)).toBeVisible();
  }
  if (!content.sample || !content.rsvp.demo) {
    await expect(rsvp.locator('form, input, textarea, select')).toHaveCount(0);
  } else {
    await expect(rsvp.getByText(/nothing is sent or saved/i)).toBeVisible();
  }
});

test('automated WCAG checks pass on the page and open gallery', async ({ page }) => {
  await page.goto('./');
  const standard = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
  const initial = await new AxeBuilder({ page }).withTags(standard).analyze();
  expect(initial.violations).toEqual([]);
  if (!coreSections.gallery) return;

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
