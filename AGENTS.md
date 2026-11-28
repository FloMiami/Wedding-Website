# Wedding Website

Build and test from this checkout using Node 24. Follow the commands in README.md.

Keep public wedding copy, dates, links, and photo metadata in `content/wedding.json` and design tokens in `public/site.css`. Only publish details the couple has approved. Keep guest data and credentials out of this repository. Live RSVP uses a link to a configured HTTPS provider. The enabled sample RSVP is a local preview and never sends or stores entries.

Use relative asset paths so the generated site works at both the domain root and /Wedding-Website/. Run the browser suite against the production build before shipping. Exercise the affected guest journeys after any behavioral or visual change. Record reproducible release blockers and unresolved checks in the project handoff.
