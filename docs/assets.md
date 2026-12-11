# Asset provenance

- `public/images/` contains original AI-generated sample wedding imagery commissioned for this project. It depicts a fictional couple and locations, and was resized and compressed locally. Replace it with approved photographs before the real launch.
- `public/favicon.svg` is an original geometric mark created for this site.
- Instrument Serif regular and italic, from [Fontsource 5.3.0](https://www.npmjs.com/package/@fontsource/instrument-serif/v/5.3.0), and DM Sans Variable, from [Fontsource 5.3.0](https://www.npmjs.com/package/@fontsource-variable/dm-sans/v/5.3.0), are self-hosted Latin WOFF2 subsets. Their SIL Open Font License 1.1 notices are in [public/fonts/](../public/fonts/).
- Great Vibes (calligraphy display), from [Google Fonts / Great Vibes](https://github.com/googlefonts/great-vibes), is self-hosted as a Latin WOFF2 subset under SIL OFL 1.1 (`public/fonts/great-vibes-OFL.txt`).
- `public/engravings.svg` contains original vector art for the timelines and stationery. `public/stationery.svg` contains original line drawings (villa, coach, banquet, heart locket, pearl divider) created for this invitation.
- `public/images/IMG_2565.jpeg` is the satin bow supplied by the project owner (retained in the repo; the interactive envelope opens via the photographic wax seal).
- `public/invitation.mp3` is an original synthesized sixteen-second ambient loop created for this sample and normalized for playback.

## Production envelope photographs

Couple-supplied JPG stills, optimized locally to WebP for the interactive invitation gate and section texture:

| Local file | Role | Source note |
| --- | --- | --- |
| `public/images/ornaments/envelope-closed.webp` | Closed opening-screen composite (shown until open starts) | Owner-supplied photo `91533922-…_L0_001.jpg`; scaled and compressed to WebP. |
| `public/images/ornaments/envelope-tulle.webp` | Opened / inner hero tulle-lace texture | Owner-supplied photo `2998982B-…_L0_001.jpg`; scaled and compressed to WebP. |
| `public/images/ornaments/lace-border.webp` | Section lace dividers | Owner-supplied photo `B04AD8AD-…_L0_001.jpg`; scaled and compressed to WebP. |
| `public/images/ornaments/wax-seal-al.webp` | Interactive A&L wax-seal button (transparent) | Owner-supplied photo `89B43ADC-…_L0_001.jpg`; paper keyed out, soft shadow retained. |
| `public/images/ornaments/flap-upper-photo.webp` | Upper embroidered lace flap layer | Cropped/masked from closed envelope; baked seal punched out. |
| `public/images/ornaments/flap-lower-photo.webp` | Lower embroidered lace flap layer | Cropped/masked from closed envelope; baked seal punched out. |
| `public/images/ornaments/silk-left.webp` / `silk-right.webp` | Translucent silk halves | Masked from tulle photo; center seal punched out. |
| `public/images/ornaments/envelope-liner.webp` | Envelope body behind stationery | Closed photo with seal punched for the open sequence. |
| `public/images/ornaments/flap-upper.webp` / `flap-lower.webp` | Lace-border flap accents (retained) | From lace-border source; lower is vertical flip. |

## Earlier ornament sources (stationery redesign, retained)

| Local file | Source | Rights |
| --- | --- | --- |
| `public/images/ornaments/met-lace-*.webp` | [Met Museum object 222508 — Border](https://www.metmuseum.org/art/collection/search/222508) (Gift of Mary Humphreys Johnston, 1930). Public Domain per Met Open Access. Downloaded from the Met Collection API (`primaryImage`), cropped/contrast-adjusted and compressed locally to WebP ivory/burgundy/photo variants. Object metadata snapshot: `docs/met-222508.json`. |
| `public/images/ornaments/ribbon-divider.webp` | [FreeSVG — Vintage Ribbon Bow Divider Line Art](https://freesvg.org/vintage-ribbon-bow-divider-line-art) (OpenClipart public domain / CC0). Downloaded PNG, tinted champagne taupe, compressed to WebP. |
| `public/images/ornaments/floral-divider.webp` | [FreeSVG — Ornate Floral Decorative Divider Engraving](https://freesvg.org/ornate-floral-decorative-divider-engraving) (public domain / CC0). Cropped, background cleared, tinted burgundy, compressed to WebP. |
| `public/images/ornaments/wax-seal.webp` | Earlier raster wax-seal disc created for the stationery preview (superseded on the gate by `wax-seal-al.webp`). |
