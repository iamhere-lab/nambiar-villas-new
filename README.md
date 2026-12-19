# Nambiar Ultra-Luxury Villas, Bannerghatta Road (Harbor-style site)

A second landing site for the project, separate from nambiarvillas.in (repo `iamhere-lab/nambiarbannerghatta`).
All project text, images, the Buildnest channel-partner disclaimer and the lead wiring come from that site.
The layout and motion follow the Digital Rubix "Harbor" template reference: dark bands, gradient buttons,
a split hero with a glass summary card and an enquiry panel. The colours are charcoal and lime from the
Nambiar logo (chosen 19 Dec 2026 over the template's navy and gold). All colours live in the `:root` block at
the top of `assets/css/styles.css`.

Static site, no framework. Hosting: GitHub Pages (`.nojekyll` is included).

## Files

| Path | What it is |
|---|---|
| `index.html` | The landing page. Carries an inlined copy of the CSS, config and tag loader. |
| `thank-you.html` | Shown after a confirmed enquiry. Fires the `lead_thank_you` conversion event once per lead. |
| `privacy.html` | Buildnest privacy policy, adapted from the SOBHA ParQ City site. |
| `assets/css/styles.css` | All styles. Source of truth. |
| `assets/js/config.js` | Deployment settings. Source of truth. |
| `assets/js/tags.js` | Loads Google Tag Manager and Microsoft Clarity on live hosts only. Source of truth. |
| `assets/js/main.js` | Forms, popup, plans lock, gallery, lightbox, tabs. Loaded directly, not inlined. |
| `build.py` | Copies the three sources of truth into the pages. |

## After editing styles.css, config.js or tags.js

```
python3 build.py
```

Editing the HTML text or `main.js` needs no build step.

## Going live

1. Set `siteUrl` in `assets/js/config.js` to the production address, e.g. `"https://example.in/"`.
2. Run `python3 build.py`. It writes the canonical tag, Open Graph URLs, `CNAME`, `sitemap.xml` and `robots.txt`.
3. Push to GitHub, enable Pages on the default branch, and point the domain's DNS at GitHub Pages.

## Leads and tracking

- Leads POST to this site's own Pabbly webhook (workflow "Buildnest | Nambiar Villas New Site (Harbor) |
  Website > Sheet", Buildnest folder; nambiarvillas.in has a separate one), with the same field names as
  nambiarvillas.in, so they land in the
  "Nambiar | Google" tab of the Buildnest Nambiar Villas lead tracker. `page_url` tells the two sites apart.
- GTM container `GTM-PGCN8DX2` (this site's own; nambiarvillas.in uses `GTM-PL64RQHR`), loaded on all three
  pages from `gtmId` in `assets/js/config.js`. Same Clarity project and the same dataLayer event names:
  `form_start`, `form_error`, `form_submit`, `lead_submit_success`, `lead_submit_error`, `popup_open`,
  `cta_click`, and `lead_thank_you` / `thank_you_revisit` on the thank-you page.
- Preview links, localhost and local files never send a lead and never load tags. The form still walks through
  to the thank-you page, which shows a "Preview walk-through" banner.

## Form rules (Buildnest standard)

- Required consent tick-box naming Buildnest Realty Pvt Ltd, with a Privacy Policy link. Set
  `consentCheckbox: false` in config to use the plain notice line that nambiarvillas.in uses.
- No junk-lead filters, honeypots, time blocks or repeat-lead suppression.
- No phone or WhatsApp buttons until `phoneDisplay` + `phoneE164` or `whatsappNumber` are set in config.

## Motion

Follows the Harbor reference screen recording. All of it is CSS plus plain script in `main.js`, no library.

- Popup: two panels on desktop (project summary beside the form), bottom sheet on phones. It rises and
  scales in over a blurred backdrop and drops out on close. `popupRepeatSeconds` in config re-opens it after
  each close, as the reference does about every 10 seconds. It is 0 (off) by default.
- Header: turns to glass once the page scrolls, hides while scrolling down, returns on scrolling up.
- Hero: slides cross-fade with a slow zoom. On desktop the hero image shrinks and rounds off as it scrolls away.
- Gradient buttons: a light sheen passes across every few seconds.
- Key figures count up from zero the first time they are seen.
- Scroll reveals: headings, text, cards, price rows, plans, gallery tiles, list rows and FAQ items fade and
  slide in, staggered.
- Scroll-linked: the about image, map and list cards tilt flat; amenity tiles settle from a
  loose scatter into the grid; the developer card and the closing card grow to full size.
- Pointer devices: price rows lean toward the cursor; gallery captions and a zoom mark appear on hover.

Only elements that start below the fold are animated in, so nothing visible on load is hidden first.
Everything is skipped when the visitor's device asks for reduced motion.

## Plans

The master plan, villa layout and four floor plans show a blurred low-resolution preview until an enquiry is made
in the session. They are then unlocked on the page and shown on the thank-you page.

## Fonts

Outfit (headings) and Plus Jakarta Sans (body), self-hosted variable fonts under the SIL Open Font License.
`rupee-wght-normal.woff2` supplies the rupee sign for both families.
