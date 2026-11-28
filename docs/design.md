# Product and design

## Black-tie revision

The invitation opens through a replayable cream-paper envelope with an embossed monogram, a perforated flap edge, and an original satin bow illustration. Warm ivory, ink, and restrained taupe frame a monochrome formal portrait and new line drawings. Core event details are available through direct links and without JavaScript. The carousel uses native scroll snap and keeps the existing keyboard-friendly photo viewer. An explicit music choice starts a local audio loop. CSS handles motion and respects reduced-motion settings.

This sample uses Alex and Eleanor, The Everly Estate, and November 12, 2026. The countdown stays at zero after that date. Calendar data is derived at build time from offset-aware timestamps and produces a downloadable iCalendar file. The RSVP card links to a real provider when configured. An opt-in demo RSVP previews accept and decline outcomes in memory and clears all fields after preview. It transmits and persists no entries.

## Initial release notes

The site gives guests a date and location at a glance, then supports three paths from the invitation: learn about the wedding and itinerary, plan travel, or check RSVP availability. Story and photography are available as guests scroll. The launch uses sample content and leaves RSVP inactive.

## Direction

Luxury editorial was the first choice. Large high-contrast serif type, warm paper, olive and wine tones, generous margins, and local cinematic photography evoke a printed invitation. The content borrows modern minimalism’s scan-friendly headings and straightforward navigation. Success means the site still reads clearly at 320 CSS pixels with keyboard navigation and with image loading delayed.

| Rank | Direction | Tradeoff and reference |
| --- | --- | --- |
| 1 | Luxury editorial | The strongest photographic opening. Requires careful cropping and overlay contrast. The anchor masthead concept is visible in [Start Bootstrap Creative](https://github.com/StartBootstrap/startbootstrap-creative), MIT. |
| 2 | Modern minimalist | Easy to scan and fast to load. Less visual distinction with placeholder photos. [Jekyll Minima](https://github.com/jekyll/minima), MIT. |
| 3 | Romantic contemporary | Welcoming split panels and ceremony timeline, with a higher risk of ornament crowding mobile content. [Ram & Antara](https://github.com/rampatra/wedding-website), GPL-3.0. |

Public reference layouts and license files were consulted for inspiration. Premium vendor showcase requests were blocked by the network proxy. No reference templates or assets are included.

Accessible day-of information and travel details were prioritized ahead of a countdown, account system, or embedded maps. The guest-flow examples in [Cloudzyro](https://github.com/Cloudzyro/template-wedding) and [FormTango](https://github.com/formtango/wedding-website-template) informed the itinerary, travel and RSVP states. The quality target is [WCAG 2.2 AA](https://github.com/w3c/wcag/blob/main/guidelines/index.html), supported by browser and automated checks plus human review before a real invitation is sent.

## Architecture and acceptance

Node prerenders a single accessible HTML page from versioned JSON. Compared with Astro and Eleventy, this small one-page project needs fewer moving parts. Compared with client-only rendering, key copy and anchors remain available before JavaScript runs. CSS handles presentation. JavaScript enhances the mobile navigation and native photo dialog. The site requires no runtime packages or backend, and the RSVP provider can be configured independently.

Release acceptance requires successful production build and base-path checks, no missing assets or console errors, keyboard-accessible navigation and gallery, responsive layouts, clear inactive RSVP behavior, and successful automation on the artifact Pages will deploy. The site recognizes reduced-motion settings. Local photos use compressed WebP, and the hero has a smaller mobile variant. The optional countdown was omitted to give the wedding date visual priority.

## Engineering practices

Project instructions, centralized content, and documented decisions capture durable context. Independent research, deterministic browser checks, and separate review passes provide evidence against the acceptance criteria. Findings are corrected and rechecked before release. Automated deployment is gated on verification. Agent infrastructure, reusable evaluation frameworks, and a CMS are deferred until the project has a demonstrated need for them.

## Verification and release status

The sample build passed the Playwright suite at the Pages subpath in Chromium. Coverage includes 320, 390, 768 and 1440 CSS pixel layouts, required assets, internal links, browser errors, keyboard focus and reduced motion, gallery and FAQ interactions, optional-content fixtures, RSVP provider configuration, and axe checks for the page and gallery. Independent browser walkthroughs covered six guest journeys. Visual review checked 320, 390, 820 and 1440 CSS pixel layouts. The engineering review found no critical or high-severity issues after corrections.

Lighthouse 13.6.0 scored the local production build 99/100/100 on mobile and 100/100/100 on desktop for performance, accessibility and best practices. To reproduce, start the production preview at `/Wedding-Website/` using the README command, then run:

```sh
npx --yes lighthouse@13.6.0 http://127.0.0.1:4173/Wedding-Website/ \
  --chrome-flags='--headless' \
  --only-categories=performance,accessibility,best-practices
```

Set `CHROME_PATH` if Lighthouse needs the path to your browser and add `--preset=desktop` for the desktop audit. Local Lighthouse and axe results cover automated checks. Real guest feedback and live Pages verification remain outstanding.

The initial push to `main` succeeded. The cloud network denied access to the Pages settings API and the expected public URL, so remote CI and deployment status could not be verified. See the README for the Pages activation steps. Travel, registry, contact, and RSVP links need approved information from the couple before sending invitations.
