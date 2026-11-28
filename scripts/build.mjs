import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { calendarFile } from './calendar.mjs';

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
    <h2 id="${id}-heading" data-reveal>${heading}</h2>
    ${body}
  </div>
</section>`;
}

const { story, details, schedule, gallery, travel, party, faq, registry, rsvp, contact, event, receptionMenu, localGuide } = content;
const ics = details && event ? calendarFile(event, content.couple, details) : '';
const engravingNames = new Set(['bow', 'coupe', 'case', 'rings', 'letter', 'disco', 'car', 'swan', 'tux', 'gown', 'plane', 'estate', 'plate', 'quill', 'gifts', 'table']);
function engraving(name) {
  return engravingNames.has(name) ? `<svg class="engraving" aria-hidden="true" focusable="false"><use href="engravings.svg#${name}"/></svg>` : '';
}
function ornaments(...names) {
  return `<div class="ornaments" aria-hidden="true">${names.map(engraving).join('')}</div>`;
}
function timeline(items, label) {
  return `<ol class="schedule-list">${items.map(item => `<li data-reveal><p class="schedule-time">${e(item[label])}</p><div><h3>${e(item.title)}</h3><p>${e(item.description)}</p></div>${engraving(item.art)}</li>`).join('')}</ol>`;
}
const countdown = event && Number.isFinite(Date.parse(event.start)) && event.countdown !== false ? section('countdown', 'Countdown', `
  <div class="countdown-grid" data-countdown="${e(event.start)}" hidden>
    ${['Days', 'Hours', 'Minutes', 'Seconds'].map(label => `<div><strong data-unit>00</strong><span>${label}</span></div>`).join('')}
  </div>
  <p class="event-date"><time datetime="${e(content.date)}">${content.date.slice(8)} . ${content.date.slice(5, 7)} . ${content.date.slice(2, 4)}</time></p><p class="eyebrow" data-countdown-note>Formal invitation to follow</p>`, 'countdown', 'Save the date') : '';
function travelGroup(title, entries, art) {
  return entries?.length ? `<div class="travel-group"><h3>${title}</h3><ul>${entries.map(item => `<li>${engraving(art)}<h4>${e(item.name)}</h4><p>${e(item.note)}</p>${external(item.url, item.linkLabel ?? 'More information')}</li>`).join('')}</ul></div>` : '';
}
const rsvpUrl = rsvp?.providerUrl && !content.sample ? httpsUrl(rsvp.providerUrl) : '';
const venueTime = schedule?.length ? new Intl.DateTimeFormat('en-US', {
  timeZone: content.timeZone,
  timeZoneName: 'longGeneric',
}).formatToParts(new Date(content.date + 'T12:00:00Z')).find(part => part.type === 'timeZoneName').value : '';
const email = contact?.email || '';
if (email && !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) throw new Error('Invalid contact email');

const heroSmall = content.hero?.smallSrc ? { src: content.hero.smallSrc } : null;
const photos = [content.hero, heroSmall, story?.photo, content.footerPhoto, ...(gallery ?? [])].filter(Boolean);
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
  [gallery?.length, '#gallery', 'Gallery'], [travel?.length || content.airports?.length || content.hotels?.length, '#travel', 'Travel'],
  [faq?.length, '#faq', 'FAQ'],
].filter(([visible]) => visible);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${content.sample ? 'Sample wedding invitation. ' : ''}${couple} · ${shortDate} · ${e(content.location)}">
<meta name="theme-color" content="#faf8f5">
<title>${couple} | Wedding</title>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="site.css">
<script src="site.js" defer></script>
</head>
<body>
${content.envelope ? `<dialog id="invitation-gate" aria-labelledby="gate-title">
  <div class="gate-paper" aria-hidden="true"><div class="gate-flap"><div class="flap-ink"></div></div><div class="gate-fold"></div></div>
  <div class="gate-content">
    <p class="eyebrow">${content.sample ? 'Sample invitation' : 'A wedding invitation'}</p>
    <p id="gate-title" class="gate-monogram">${initials}</p>
    <button class="gate-seal" type="button" data-open>
      <img src="envelope-bow.svg" alt="">
      <span class="eyebrow">${content.music ? 'Open with music' : 'Open invitation'}</span>
    </button>
    ${content.music ? '<button class="quiet-open" type="button" data-open data-silent>Open silently</button>' : ''}
  </div>
</dialog>` : ''}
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
      <p class="eyebrow">We’re getting married</p>
      <h1 id="couple">${names[0]} <em>&amp;</em> ${names[1]}</h1>
      <p class="hero-meta"><time datetime="${e(content.date)}">${dateLabel(content.date, {day:'numeric', month:'long', year:'numeric'}).replace(/^(\w+) (\d+), (\d+)$/, '$2 $1 $3')}</time><span aria-hidden="true"></span>${e(content.location)}</p>
      ${rsvp ? '<a class="button hero-button" href="#rsvp">Confirm attendance</a>' : ''}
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
  ${gallery?.length ? section('gallery', 'Glimpse of us', `
    <div class="gallery-grid" aria-label="Wedding photographs">${gallery.map(photo => `<a href="${imagePath(photo)}" data-photo aria-label="View photo: ${e(photo.alt)}">${image(photo)}</a>`).join('')}</div>
    <dialog id="photo-dialog" aria-label="Photo gallery">
      <div class="dialog-body">
        <button type="button" class="dialog-close" aria-label="Close photo" autofocus>×</button>
        <img alt=""><p class="photo-caption" aria-live="polite"></p>
        <div class="dialog-controls"><button type="button" data-step="-1">← Previous</button><button type="button" data-step="1">Next →</button></div>
      </div>
    </dialog>`, 'gallery', 'A few favorite moments') : ''}
  ${countdown}
  ${story ? `<section class="story wrap${story.photo ? '' : ' story-text'}" id="story" aria-labelledby="story-heading">
    <div class="story-copy">
      ${ornaments('swan', 'coupe', 'swan')}
      <p class="eyebrow">Our story</p>
      <h2 id="story-heading" data-reveal>${e(story.title)}</h2>
      ${(story.paragraphs ?? []).map(paragraph => `<p>${e(paragraph)}</p>`).join('')}
    </div>
    ${story.photo ? `<figure class="story-photo">${image(story.photo)}</figure>` : ''}
    ${story.timeline?.length ? timeline(story.timeline, 'date') : ''}
  </section>` : ''}
  ${schedule?.length ? section('schedule', 'Our special day', `
    ${ornaments('letter', 'rings', 'coupe', 'disco', 'car')}
    <p class="section-note">All times are local to the venue (${e(venueTime)}).</p>
    ${timeline(schedule, 'time')}`, 'schedule', 'Order of events') : ''}
  ${details ? section('details', 'Event details', `
    <div class="invitation-card" data-reveal>
      <p class="event-date"><time datetime="${e(content.date)}">${fullDate}</time></p>
      <h3>${e(details.venue)}</h3><p>${e(details.address)}</p>
      ${content.sample ? '<p class="venue-sample">Sample venue and address</p>' : ''}
      <p>${e(details.ceremony)}</p><p>${e(details.reception)}</p>
      <div class="card-actions">
        ${details.directionsUrl ? `<a class="button" href="${httpsUrl(details.directionsUrl)}">Open in Google Maps</a>` : ''}
        ${ics ? '<a class="button" href="wedding.ics" download>Add to calendar</a>' : ''}
      </div>
      ${engraving('estate')}
    </div>`, 'details', 'Celebrate with us') : ''}
  ${details?.dressCode ? section('attire', 'Dress code', `
    <div class="invitation-card" data-reveal>${ornaments('tux', 'bow', 'gown')}<p class="eyebrow">Black tie / Formal</p><p>${e(details.dressCode)}</p></div>`, 'attire') : ''}
  ${rsvp ? section('rsvp', 'A seat <em>awaits for you</em>', `
    ${ornaments('letter', 'quill', 'bow')}
    <div class="invitation-card" data-reveal>
      ${!rsvpUrl ? '<p class="rsvp-status">RSVP is not open yet. When it opens, you’ll find the RSVP link here.</p>' : ''}
      ${rsvp.deadline ? `<p>${rsvpUrl ? 'Please respond by' : 'Planned RSVP deadline:'} <time datetime="${e(rsvp.deadline)}">${dateLabel(rsvp.deadline, { dateStyle: 'long' })}</time>.</p>` : ''}
      ${rsvpUrl ? `<a class="button light-button" href="${rsvpUrl}">Open RSVP</a>` : ''}
      ${rsvp.demo && content.sample && !rsvpUrl ? `<form class="rsvp-form" data-rsvp-demo hidden>
        <p class="demo-notice">Demo RSVP · Use sample details. Nothing is sent or saved.</p>
        <label>Full name <input required type="text" autocomplete="off" maxlength="100"></label>
        <label>Email address <input required type="email" autocomplete="off" maxlength="254"></label>
        <fieldset><legend>Will you be attending?</legend>
          <label><input type="radio" name="attending" value="yes" required> Joyfully Accepts</label>
          <label><input type="radio" name="attending" value="no"> Regretfully Declines</label>
        </fieldset>
        <fieldset data-seats disabled hidden><legend>Seats</legend>
          <label><input type="radio" name="seats" value="1" checked> Just me</label>
          <label><input type="radio" name="seats" value="2"> Two of us</label>
        </fieldset>
        <label data-guest hidden>Guest’s full name <input type="text" autocomplete="off" disabled maxlength="100"></label>
        <label>Message for the couple <textarea rows="3" maxlength="500"></textarea></label>
        <button type="submit" class="button">Preview RSVP</button>
        <p class="rsvp-confirmation" role="status" hidden></p>
      </form>` : ''}
      ${engraving('estate')}
    </div>`, 'rsvp', 'Kindly reply') : ''}
  ${travel?.length || content.airports?.length || content.hotels?.length ? section('travel', 'Travel &amp; accommodations', `
    <div class="travel-grid">${(travel ?? []).map(item => `<div>${engraving(item.art)}<h3>${e(item.title)}</h3><p>${e(item.description)}</p>${external(item.url, item.linkLabel ?? 'More information')}</div>`).join('')}</div>
    ${travelGroup('Airports', content.airports, 'plane')}
    ${travelGroup('Where to stay', content.hotels, 'estate')}`, 'travel', 'For our guests') : ''}
  ${localGuide?.length ? section('guide', 'While you’re here', `<div class="guide-grid">${localGuide.map(item => `<article class="dark-card">${engraving(item.art)}<h3>${e(item.title)}</h3><p>${e(item.description)}</p></article>`).join('')}</div>`, 'guide', 'The local guide') : ''}
  ${receptionMenu?.courses?.length ? section('food-menu', 'Food menu', `
    ${ornaments('table')}
    <div class="invitation-card" data-reveal><ul class="food-list">${receptionMenu.courses.map(item => `<li>${engraving('plate')}<div><h3>${e(item.title)}</h3><p>${e(item.description)}</p></div></li>`).join('')}</ul>
    ${receptionMenu.kids?.length ? `<p class="eyebrow">Children’s menu</p><ul class="kids-menu">${receptionMenu.kids.map(item => `<li>${e(item)}</li>`).join('')}</ul>` : ''}</div>`, 'food-menu', 'At the reception') : ''}
  ${party?.length ? section('party', 'Our wedding party', `<ul class="party-list">${party.map(person => `<li><h3>${e(person.name)}</h3><p>${e(person.role)}</p></li>`).join('')}</ul>`, 'party') : ''}
  ${faq?.length ? section('faq', 'Good to know', `<div class="faq-list">${faq.map(item => `<details><summary>${e(item.question)}<span aria-hidden="true"></span></summary><p>${e(item.answer)}</p></details>`).join('')}</div>`, 'faq', 'Frequently asked questions') : ''}
  ${registry && (registry.message || registry.links?.length) ? section('registry', 'Wedding gift <em>registry</em>', `${ornaments('gifts')}<div class="invitation-card" data-reveal><p>${e(registry.message)}</p>${(registry.links ?? []).map(link => external(link.url, link.label)).join(' ')}
    ${content.sample && !registry.links?.length ? '<details class="registry-preview"><summary class="button">View our registry</summary><p>Sample registry. Gift links will appear here when available.</p></details>' : ''}
    </div>`, 'registry') : ''}
</main>
<footer class="footer">
  ${content.footerPhoto ? `<figure class="footer-photo">${image(content.footerPhoto)}</figure>` : ''}
  <div class="wrap footer-inner">
    <div><a class="monogram" href="#top" aria-label="${monogramLabel}">${initials}</a><p>${shortDate} · ${e(content.location)}</p>${details ? `<p>${e(details.venue)}</p>` : ''}</div>
    ${contact && (contact.message || email) ? `<div id="contact"><h2>Questions?</h2><p>${e(contact.message)}</p>${email ? `<a class="text-link" href="mailto:${e(email)}">Email us</a>` : ''}</div>` : ''}
    ${content.envelope ? '<button class="text-link replay-gate" type="button" hidden>Replay envelope</button>' : ''}
    <a class="text-link" href="#top">Back to top <span aria-hidden="true">↑</span></a>
  </div>
</footer>
${content.envelope && content.music ? '<button class="audio-toggle" type="button" aria-pressed="false" hidden>Music <span>off</span></button><audio id="invitation-audio" src="invitation.mp3" loop preload="none"></audio>' : ''}
</body>
</html>
`;

if (!values.out) await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp('public', output, { recursive: true });
await writeFile(resolve(output, 'index.html'), html);
await writeFile(resolve(output, '.nojekyll'), '');
if (ics) await writeFile(resolve(output, 'wedding.ics'), ics);
console.log('Built wedding website to ' + output);
