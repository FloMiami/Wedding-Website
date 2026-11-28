import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { content: { type: 'string' }, out: { type: 'string' } } });
const content = JSON.parse(await readFile(values.content ?? 'content/wedding.json', 'utf8'));
const output = resolve(values.out ?? 'dist');
if (values.out && await stat(output).catch(error => {
  if (error.code !== 'ENOENT') throw error;
})) throw new Error('--out must point to a new directory');

const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
function httpsUrl(value) {
  if (!value) return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('External links must use HTTPS without credentials');
  }
  return e(url.href);
}
function dateLabel(value, options) {
  const date = new Date(value + 'T00:00:00Z');
  if (date.toISOString().slice(0, 10) !== value) throw new Error('Use a valid date in YYYY-MM-DD format');
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(date);
}
const fullDate = dateLabel(content.date, { dateStyle: 'full' });
const shortDate = dateLabel(content.date, { month: 'long', day: 'numeric', year: 'numeric' });
const names = content.couple.map(e);
const couple = names.join(' &amp; ');
const firstLetters = content.couple.map(name => e(Array.from(name)[0]));
const initials = firstLetters.join(' <i>&amp;</i> ');
const monogramLabel = firstLetters.join(' &amp; ') + ', ' + couple + ' home';

function imagePath(photo) {
  if (!/^images\/[\w-]+\.(avif|webp|jpg|jpeg|png)$/i.test(photo.src)) {
    throw new Error('Photo paths must point to an image inside public/images');
  }
  return e(photo.src);
}
function image(photo, attributes = 'loading="lazy" decoding="async"') {
  return photo ? `<img src="${imagePath(photo)}" alt="${e(photo.alt)}" ${attributes}>` : '';
}
function external(value, label) {
  return value ? `<a class="text-link" href="${httpsUrl(value)}">${e(label)}</a>` : '';
}
function section(id, heading, body, classes = '', eyebrow = '') {
  return `<section id="${id}" class="section ${classes}" aria-labelledby="${id}-heading">
  <div class="wrap">
    ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
    <h2 id="${id}-heading">${heading}</h2>
    ${body}
  </div>
</section>`;
}

const { story, details, schedule, gallery, travel, party, faq, registry, rsvp, contact } = content;
const rsvpUrl = rsvp?.providerUrl && !content.sample ? httpsUrl(rsvp.providerUrl) : '';
const venueTime = schedule?.length ? new Intl.DateTimeFormat('en-US', {
  timeZone: content.timeZone,
  timeZoneName: 'longGeneric',
}).formatToParts(new Date(content.date + 'T12:00:00Z')).find(part => part.type === 'timeZoneName').value : '';
const email = contact?.email || '';
if (email && !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) throw new Error('Invalid contact email');

const heroSmall = content.hero?.smallSrc ? { src: content.hero.smallSrc } : null;
const photos = [content.hero, heroSmall, story?.photo, ...(gallery ?? [])].filter(Boolean);
await Promise.all(photos.map(async photo => {
  const file = await stat('public/' + imagePath(photo)).catch(error => {
    if (error.code === 'ENOENT') throw new Error('Missing image: ' + photo.src, { cause: error });
    throw error;
  });
  if (!file.isFile()) throw new Error('Missing image: ' + photo.src);
}));

const links = [
  [story, '#story', 'Our Story'], [details, '#details', 'The Wedding'],
  [!details && schedule?.length, '#schedule', 'Schedule'],
  [gallery?.length, '#gallery', 'Gallery'], [travel?.length, '#travel', 'Travel'],
  [faq?.length, '#faq', 'FAQ'],
].filter(([visible]) => visible);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${content.sample ? 'Sample wedding invitation. ' : ''}${couple} · ${shortDate} · ${e(content.location)}">
<meta name="theme-color" content="#f8f5ed">
<title>${couple} | Wedding</title>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="site.css">
<script src="site.js" defer></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="header" id="top">
  <a class="monogram" href="#top" aria-label="${monogramLabel}">${initials}</a>
  ${links.length || rsvp ? `<button class="menu-toggle" type="button" aria-controls="site-nav" aria-expanded="false" hidden>Menu <span aria-hidden="true">☰</span></button>
  <nav id="site-nav" aria-label="Primary">
    ${links.map(([, href, label]) => `<a href="${href}">${label}</a>`).join('')}
    ${rsvp ? '<a class="button header-rsvp" href="#rsvp">RSVP</a>' : ''}
  </nav>` : ''}
</header>
<main id="main" tabindex="-1">
  <section class="hero" aria-labelledby="couple">
    ${content.hero ? `<picture>${heroSmall ? `<source media="(max-width: 46rem)" srcset="${imagePath(heroSmall)}">` : ''}${image(content.hero, 'fetchpriority="high"')}</picture>` : ''}
    <div class="hero-content">
      <p class="eyebrow">${content.sample ? 'Sample wedding invitation' : 'Together with their families'}</p>
      <h1 id="couple">${names[0]} <em>&amp;</em> ${names[1]}</h1>
      <p class="hero-meta"><time datetime="${e(content.date)}">${shortDate}</time><span aria-hidden="true"></span>${e(content.location)}</p>
      ${rsvp ? '<a class="button hero-button" href="#rsvp">RSVP</a>' : ''}
    </div>
    <a class="hero-down" href="#welcome" aria-label="Continue to the invitation">↓</a>
  </section>
  <section id="welcome" class="welcome" aria-labelledby="welcome-heading">
    <span class="ornament" aria-hidden="true">✧</span>
    <p class="eyebrow">You’re invited</p>
    <h2 id="welcome-heading">A weekend to <em>remember.</em></h2>
    <p class="welcome-copy">${e(content.welcome)}</p>
    ${content.sample ? '<p class="sample-note">Sample invitation · Wedding details and photos are for demonstration.</p>' : ''}
  </section>
  ${story ? `<section class="story wrap${story.photo ? '' : ' story-text'}" id="story" aria-labelledby="story-heading">
    ${story.photo ? `<figure class="story-photo">${image(story.photo)}</figure>` : ''}
    <div class="story-copy">
      <p class="eyebrow">Our story</p>
      <h2 id="story-heading">${e(story.title)}</h2>
      ${story.paragraphs.map(paragraph => `<p>${e(paragraph)}</p>`).join('')}
    </div>
  </section>` : ''}
  ${details ? section('details', 'The wedding', `
    <p class="event-date"><time datetime="${e(content.date)}">${fullDate}</time></p>
    <div class="details-grid">
      <div><h3>${e(details.venue)}</h3><p>${e(details.address)}</p>${content.sample ? '<p class="venue-sample">Sample venue and address</p>' : ''}${external(details.directionsUrl, 'Get directions')}</div>
      <div><h3>Ceremony &amp; reception</h3><p>${e(details.ceremony)}</p><p>${e(details.reception)}</p></div>
      <div><h3>What to wear</h3><p>${e(details.dressCode)}</p></div>
    </div>${schedule?.length ? '<a class="text-link" href="#schedule">See the schedule <span aria-hidden="true">↓</span></a>' : ''}`, 'details', 'The celebration') : ''}
  ${schedule?.length ? section('schedule', 'The order of the day', `
    <p class="section-note">All times are local to the venue (${e(venueTime)}).</p>
    <ol class="schedule-list">${schedule.map(item => `<li><p class="schedule-time">${e(item.time)}</p><div><h3>${e(item.title)}</h3><p>${e(item.description)}</p></div></li>`).join('')}</ol>`, 'schedule', 'Wedding day') : ''}
  ${gallery?.length ? section('gallery', 'In photographs', `
    <div class="gallery-grid">${gallery.map(photo => `<a href="${imagePath(photo)}" data-photo aria-label="View photo: ${e(photo.alt)}">${image(photo)}</a>`).join('')}</div>
    <dialog id="photo-dialog" aria-label="Photo gallery">
      <div class="dialog-body">
        <button type="button" class="dialog-close" aria-label="Close photo" autofocus>×</button>
        <img alt=""><p class="photo-caption" aria-live="polite"></p>
        <div class="dialog-controls"><button type="button" data-step="-1">← Previous</button><button type="button" data-step="1">Next →</button></div>
      </div>
    </dialog>`, 'gallery', 'A few favorite moments') : ''}
  ${travel?.length ? section('travel', 'Travel &amp; stay', `
    <div class="travel-grid">${travel.map(item => `<div><h3>${e(item.title)}</h3><p>${e(item.description)}</p>${external(item.url, item.linkLabel ?? 'More information')}</div>`).join('')}</div>`, 'travel', 'For our guests') : ''}
  ${party?.length ? section('party', 'Our wedding party', `<ul class="party-list">${party.map(person => `<li><h3>${e(person.name)}</h3><p>${e(person.role)}</p></li>`).join('')}</ul>`, 'party') : ''}
  ${faq?.length ? section('faq', 'Good to know', `<div class="faq-list">${faq.map(item => `<details><summary>${e(item.question)}<span aria-hidden="true"></span></summary><p>${e(item.answer)}</p></details>`).join('')}</div>`, 'faq', 'Frequently asked questions') : ''}
  ${registry && (registry.message || registry.links?.length) ? section('registry', 'Registry', `<p>${e(registry.message)}</p>${(registry.links ?? []).map(link => external(link.url, link.label)).join(' ')}`, 'registry') : ''}
  ${rsvp ? section('rsvp', 'Kindly reply', `
    ${!rsvpUrl ? '<p class="rsvp-status">RSVP is not open yet. When it opens, you’ll find the RSVP link here.</p>' : ''}
    ${rsvp.deadline ? `<p>${rsvpUrl ? 'Please respond by' : 'Planned RSVP deadline:'} <time datetime="${e(rsvp.deadline)}">${dateLabel(rsvp.deadline, { dateStyle: 'long' })}</time>.</p>` : ''}
    ${rsvpUrl ? `<a class="button light-button" href="${rsvpUrl}">Open RSVP</a>` : ''}`, 'rsvp', 'Répondez s’il vous plaît') : ''}
</main>
<footer class="footer">
  <div class="wrap footer-inner">
    <div><a class="monogram" href="#top" aria-label="${monogramLabel}">${initials}</a><p>${shortDate} · ${e(content.location)}</p></div>
    ${contact && (contact.message || email) ? `<div id="contact"><h2>Questions?</h2><p>${e(contact.message)}</p>${email ? `<a class="text-link" href="mailto:${e(email)}">Email us</a>` : ''}</div>` : ''}
    <a class="text-link" href="#top">Back to top <span aria-hidden="true">↑</span></a>
  </div>
</footer>
</body>
</html>
`;

if (!values.out) await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp('public', output, { recursive: true });
await writeFile(resolve(output, 'index.html'), html);
await writeFile(resolve(output, '.nojekyll'), '');
console.log('Built wedding website to ' + output);
