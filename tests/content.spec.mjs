import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';

const run = promisify(execFile);
const source = JSON.parse(await readFile(new URL('../content/wedding.json', import.meta.url), 'utf8'));

async function buildFixture(overrides) {
  const directory = await mkdtemp(join(tmpdir(), 'wedding-content-'));
  try {
    const input = join(directory, 'wedding.json');
    const output = join(directory, 'dist');
    await writeFile(input, JSON.stringify({ ...source, ...overrides }));
    await run(process.execPath, ['scripts/build.mjs', '--content', input, '--out', output], {
      encoding: 'utf8',
    });
    return await readFile(join(output, 'index.html'), 'utf8');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('custom copy is escaped and unavailable optional sections are omitted', async ({ page }) => {
  const html = await buildFixture({
    couple: ['Ren & Co.', 'Alex'],
    details: { ...source.details, ceremonyVenue: 'A toast to <em>all</em> of you.' },
    party: [],
    registry: null,
    contact: null,
    rsvp: { deadline: '2027-09-18', providerUrl: '' },
  });
  const site = await page.evaluate(markup => {
    const document = new DOMParser().parseFromString(markup, 'text/html');
    return {
      title: document.querySelector('h1')?.textContent,
      copy: document.querySelector('main')?.textContent,
      injectedElement: document.querySelector('#details em')?.textContent,
      welcomePresent: Boolean(document.getElementById('welcome')),
      detailsBeforeGallery: Boolean(document.querySelector('#details')?.compareDocumentPosition(document.querySelector('#gallery')) & 4),
      hiddenSections: ['party', 'registry', 'contact'].filter(id => document.getElementById(id)),
      inactiveRsvp: document.querySelector('#rsvp')?.textContent,
    };
  }, html);
  expect(site.title).toContain('Ren & Co.');
  expect(site.title).toContain('Alex');
  expect(site.copy).toContain('A toast to <em>all</em> of you.');
  expect(site.injectedElement).not.toBe('all');
  expect(site.welcomePresent).toBe(false);
  expect(site.detailsBeforeGallery).toBe(true);
  expect(site.hiddenSections).toEqual([]);
  expect(site.inactiveRsvp).toMatch(/RSVP is not open yet/i);
});

test('a configured RSVP links to the provider without collecting guest data', async ({ page }) => {
  const providerUrl = 'https://example.com/rsvp?event=example';
  const html = await buildFixture({
    sample: false,
    rsvp: { deadline: '2027-09-18', providerUrl },
  });
  const site = await page.evaluate(markup => {
    const document = new DOMParser().parseFromString(markup, 'text/html');
    const rsvp = document.querySelector('#rsvp');
    return {
      links: Array.from(rsvp.querySelectorAll('a[href]'), link => link.getAttribute('href')),
      dataControls: rsvp.querySelectorAll('form, input, textarea, select').length,
      text: rsvp.textContent,
    };
  }, html);
  expect(site.links).toContain(providerUrl);
  expect(site.dataControls).toBe(0);
  expect(site.text).not.toMatch(/RSVP is not open yet/i);
});

test('a sample invitation keeps a mistakenly configured RSVP link inactive', async () => {
  const providerUrl = 'https://example.com/rsvp';
  const html = await buildFixture({
    sample: true,
    rsvp: { deadline: '2027-09-18', providerUrl },
  });
  expect(html).toContain('RSVP is not open yet');
  expect(html).not.toContain(providerUrl);
});

test('the build rejects missing photographs and invalid external links', async () => {
  await expect(buildFixture({
    hero: { src: 'images/missing-test-fixture.webp', alt: 'Example' },
  })).rejects.toThrow(/Missing image: images\/missing-test-fixture\.webp/);
  await expect(buildFixture({
    sample: false,
    rsvp: { deadline: '2027-09-18', providerUrl: 'http://example.com/rsvp' },
  })).rejects.toThrow(/External links must use HTTPS/);
});

async function openMobileFixture(page, overrides) {
  const html = await buildFixture({ envelope: false, ...overrides });
  await page.route(url => url.searchParams.get('fixture') === 'content', route =>
    route.fulfill({ contentType: 'text/html', body: html }),
  );
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('./?fixture=content');
  await page.evaluate(() => document.fonts.ready);
}

test('long unbroken couple names fit a 320px phone', async ({ page }) => {
  const names = ['AlexandriannaMaximiliana', 'Constantinopoulossantiago'];
  await openMobileFixture(page, { couple: names });
  const heading = page.getByRole('heading', { level: 1 });
  for (const name of names) {
    await expect(heading).toContainText(name);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await heading.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(
    await heading.evaluate(element => element.clientWidth),
  );
});

test('a minimal invitation leaves no empty mobile menu', async ({ page }) => {
  await openMobileFixture(page, {
    hero: null,
    story: null,
    details: null,
    schedule: [],
    gallery: [],
    travel: [],
    airports: [],
    hotels: [],
    party: [],
    faq: [],
    registry: null,
    rsvp: null,
    contact: null,
  });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /menu/i })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: /primary/i })).toHaveCount(0);
});
