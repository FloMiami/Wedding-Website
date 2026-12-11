# Alex & Leidy · Wedding invitation

A sample black-tie wedding website with an optional replayable animated envelope, a photographic invitation, illustrated timelines, and the guest itinerary. Node renders the static site into `dist/`. Guests can read the invitation and use the FAQ with JavaScript disabled.

## Develop and verify

Use Node 24 and npm.

```sh
npm ci
npx playwright install --with-deps chromium
npm run dev
```

Open the local address printed by the server. Stop the development server, then run `npm test` to rebuild and test the site at its GitHub Pages subpath. To use an existing Chromium executable, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its absolute path when running tests.

```sh
npm run build
node scripts/serve.mjs --base /Wedding-Website/
```

The production server reads `dist/` and uses port 4173 by default. Stop other servers using that port before running tests.

## Personalize

Edit [content/wedding.json](content/wedding.json) and rebuild.

| To change | Edit |
| --- | --- |
| Names, date, wedding location and greeting | `couple`, `date` (YYYY-MM-DD), `timeZone` (the venue’s IANA zone), `location`, `welcome` |
| Cover photo | `hero.src`, `hero.alt`, and optional `hero.smallSrc` for mobile |
| Story and engagement | `story.title`, `story.paragraphs`, `story.photo`, and optional `story.timeline` |
| Venue, arrival, attire, ceremony and reception | `details`, including optional HTTPS `directionsUrl` |
| Envelope and music | `envelope` and `music` flags. Replace `public/invitation.mp3` with an approved track. Opening art uses `public/images/ornaments/envelope-closed.webp` and `wax-seal-al.webp`; tulle/lace textures are `envelope-tulle.webp` and `lace-border.webp`. |
| Countdown and calendar | `event.start` and `event.end` as complete ISO timestamps with offsets. Use `event.countdown: false` to hide the countdown or `event: null` to remove both. |
| Itinerary | `schedule` in chronological order, with times written in the venue’s local time |
| Gallery | `gallery` in display order, with meaningful alt text |
| Hotels, airports, and local guide | `travel`, `airports`, `hotels`, and `localGuide`. Travel groups accept optional HTTPS links. |
| Reception food and children’s options | `receptionMenu.courses` and `receptionMenu.kids` |
| Footer portrait | `footerPhoto` |
| Wedding party and common questions | `party` and `faq` |
| Registry and contact | `registry.message`, `registry.links` entries with `label` and HTTPS `url`, and `contact.message` and `contact.email` |
| RSVP | `rsvp.deadline` (YYYY-MM-DD), `rsvp.providerUrl`, and optional `rsvp.demo` for sample mode |
| Type, color and spacing | CSS custom properties in [public/site.css](public/site.css) |
| Favicon | [public/favicon.svg](public/favicon.svg) |

Place approved photos in [public/images/](public/images/) and use paths such as `images/engagement.webp`. Use WebP or AVIF where practical. Set array sections to `[]` or object sections to `null` to hide them. The navigation follows visible sections. Setting the cover photo to `null` gives the hero a solid background.

Set the calendar offsets for the venue’s local time on the event date. The build writes a UTC iCalendar file. Opening the envelope starts the music at full player volume when music is enabled. Direct links bypass the envelope. Use **Replay envelope** in the footer to reopen it. The countdown stays at zero once the configured date passes.

Review every sample detail before changing `sample` to `false`. Set an HTTPS `rsvp.providerUrl` to activate the external RSVP link. Sample mode keeps the link inactive. In sample mode, `rsvp.demo` shows a local-only form preview with accept and decline states. It sends and stores no entries and clears the fields after preview. Use fictional details when testing. The hosted provider owns submission and storage. Keep guest lists, guest responses, credentials, and private addresses out of this repository.

## Publish with GitHub Pages

1. In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**.
2. Land the verified commit on `main`. If needed, run **Verify and publish Pages** from the Actions tab on `main`.
3. After the deployment job succeeds, open the URL reported by the job. The expected default is https://flomiami.github.io/Wedding-Website/. Check the date and sample status, navigation, gallery, and RSVP from a phone and desktop.

The deployment publishes the exact artifact that passes CI. Relative asset URLs support the project subpath and a future domain root.

See [the product and design notes](docs/design.md) and [asset provenance](docs/assets.md).
