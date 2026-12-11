import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const content = JSON.parse(await readFile(new URL('../content/wedding.json', import.meta.url), 'utf8'));

test('the full phone envelope opens on tap, starts full-volume music, and can be replayed', async ({ page }) => {
  test.skip(!content.envelope || !content.music, 'Envelope music is disabled');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const gate = page.locator('#invitation-gate');
  const activation = gate.getByRole('button', { name: 'Open invitation and play music' });
  const audio = page.locator('#invitation-audio');
  await expect(gate).toBeVisible();
  await expect(gate.locator('#gate-title')).toHaveText(content.couple.map(name => [...name][0]).join(' & '));
  await expect(gate.locator('.gate-invite-names')).toContainText(content.couple.join(' & '));
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect.poll(() => page.locator('body').evaluate(el => getComputedStyle(el).overflow)).toBe('hidden');
  await expect.poll(() => gate.locator('img.gate-liner').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => gate.locator('.gate-flap-upper img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => gate.locator('.gate-flap-lower img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => gate.locator('.gate-silk-left img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => gate.locator('.gate-silk-right img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => gate.locator('img.gate-seal').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await activation.click({ position: { x: 10, y: 10 } });
  await expect(gate).toBeHidden();
  await expect(page.locator('main')).toBeFocused();
  await expect.poll(() => audio.evaluate(el => [el.paused, el.volume, el.controls])).toEqual([false, 1, false]);
  await expect(page.getByRole('button', { name: /mute|silently|music/i })).toHaveCount(0);
  await page.reload();
  await expect(gate).toBeHidden();
  await page.getByRole('button', { name: 'Replay envelope' }).click();
  await expect(gate).toBeVisible();
  await activation.focus();
  await page.keyboard.press('Enter');
  await expect(gate).toBeHidden();
  await expect.poll(() => audio.evaluate(el => el.paused)).toBe(false);
});

test('guest deep links open directly and calendar download uses the configured instants', async ({ page }) => {
  test.skip(!content.event || !content.details, 'Calendar is disabled');
  await page.goto('./#details');
  await expect(page.locator('#invitation-gate')).toBeHidden();
  await expect(page.locator('#details')).toContainText(content.details.address);
  const directions = page.getByRole('link', { name: 'Open in Google Maps' });
  const mapsUrl = content.details.directionsUrl;
  if (mapsUrl) await expect(directions).toHaveAttribute('href', new URL(mapsUrl).href);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Add to calendar' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('wedding.ics');
  const calendar = await readFile(await download.path(), 'utf8');
  const utc = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
  expect(calendar).toContain(`DTSTART:${utc(content.event.start)}\r\n`);
  expect(calendar).toContain(`DTEND:${utc(content.event.end)}\r\n`);
  const location = calendar.replace(/\r\n /g, '').split('\r\n').find(line => line.startsWith('LOCATION:'));
  expect(location.replace(/\\,/g, ',')).toContain(content.details.address);
});

test('countdown renders venue-start time and stays at zero after the event starts', async ({ page }) => {
  test.skip(!content.event?.start || content.event.countdown === false, 'Countdown is disabled');
  const start = Date.parse(content.event.start);
  await page.clock.setFixedTime(start - 90_061_000);
  await page.goto('./#countdown');
  const units = page.locator('[data-unit]');
  await expect(units).toHaveText(['01', '01', '01', '01']);
  await page.clock.setFixedTime(start + 1000);
  await expect(units).toHaveText(['00', '00', '00', '00']);
  await expect(page.getByText(/wedding date has passed/i)).toBeVisible();
  await expect(page.locator('#countdown time')).toBeVisible();
});

test('demo RSVP validates guests and previews accept or decline without a network submission', async ({ page }) => {
  test.skip(!content.sample || !content.rsvp?.demo, 'Demo RSVP is unavailable');
  await page.goto('./#rsvp');
  const form = page.locator('[data-rsvp-demo]');
  const status = form.getByRole('status');
  const preview = form.getByRole('button', { name: 'Preview RSVP' });
  const requests = [];
  page.on('request', request => {
    if (request.method() !== 'GET' || request.url().includes('tester%40')) requests.push(request.url());
  });
  const fillSample = async () => {
    await form.getByLabel('Full name', { exact: true }).fill('Sample Guest');
    await form.getByLabel('Email address').fill('tester@example.com');
  };
  await fillSample();
  await form.getByLabel('Joyfully Accepts').check();
  await form.getByLabel('Two of us').check();
  const guest = form.getByLabel('Guest’s full name');
  await expect(guest).toBeVisible();
  await preview.click();
  await expect(guest).toBeFocused();
  await guest.fill('Sample Plus One');
  await preview.click();
  await expect(status).toContainText('Joyfully accepts for two guests. Nothing was sent or saved.');
  await expect(guest).toBeHidden();
  await fillSample();
  await form.getByLabel('Regretfully Declines').check();
  await preview.click();
  await expect(status).toContainText('Regretfully declines. Nothing was sent or saved.');
  expect(requests).toEqual([]);
  await expect(page).toHaveURL(/#rsvp$/);
});

test('the photo strip can be dragged with a mouse without opening a photo', async ({ page }) => {
  test.skip((content.gallery?.length ?? 0) < 3, 'Multiple gallery photos required');
  await page.goto('./#gallery');
  const strip = page.locator('.gallery-grid');
  await strip.scrollIntoViewIfNeeded();
  const box = await strip.boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * .85, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .25, y, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => strip.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await expect(page.getByRole('dialog', { name: 'Photo gallery' })).toBeHidden();
});
