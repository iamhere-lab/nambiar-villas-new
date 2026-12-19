/*
 * Nambiar Ultra-Luxury Villas, Bannerghatta Road (Harbor-style site): deployment configuration.
 * Everything that differs between preview and production lives here.
 * Nothing secret belongs in this file: it is shipped to the browser.
 * Each HTML page carries an inlined copy of this object: run `python3 build.py` after editing.
 */
window.SS_CONFIG = {
  /* Full production address with trailing slash, e.g. "https://example.in/".
   * Empty until the domain is decided. build.py uses it for the canonical tag, Open Graph URLs,
   * sitemap.xml and the CNAME file. */
  siteUrl: "https://nambiarvillas.site/",

  /* Optional. Hostnames on which leads and tracking are live, e.g. ["example.in", "www.example.in"].
   * Empty = live everywhere except local files, localhost and Claude preview links. */
  liveHosts: [],

  /* Lead delivery: this site's own Pabbly webhook (URL-encoded POST, no CORS preflight). It belongs to the
   * workflow "Buildnest | Nambiar Villas New Site (Harbor) | Website > Sheet" in the Buildnest folder, set up
   * 19 Dec 2026; nambiarvillas.in keeps its own separate workflow and webhook.
   * Leads land in the "Nambiar | Google" tab of the Buildnest Nambiar Villas lead tracker, with the same
   * field names as nambiarvillas.in. The page_url field tells the two sites apart. */
  leadEndpoint: "https://connect.pabbly.com/workflow/sendwebhookdata/IjU3NjcwNTZhMDYzNTA0MzE1MjZiNTUzMTUxMzYi_pc",
  leadEndpointMode: "form",
  leadSource: "Website - Nambiar Bannerghatta Villas landing page",

  /* Redirect here after a confirmed submission. */
  thankYouUrl: "thank-you.html",

  /* Tracking: this site's own Google Tag Manager container (GTM-PGCN8DX2, set 19 Dec 2026; nambiarvillas.in
   * uses GTM-PL64RQHR) and the same Microsoft Clarity project as nambiarvillas.in.
   * Loaded on every page, on live hosts only. Empty string switches a tag off. */
  gtmId: "GTM-PGCN8DX2",
  clarityId: "zkn6butf6v",

  /* Sales / channel-partner number. Call buttons stay hidden until both are set.
   * Example: phoneDisplay "98765 43210", phoneE164 "+919876543210". */
  phoneDisplay: "",
  phoneE164: "",

  /* WhatsApp number, digits only with country code (e.g. "919876543210"). WhatsApp buttons stay hidden until set. */
  whatsappNumber: "",
  whatsappMessage: "Hi, I'm interested in Nambiar villas on Bannerghatta Road. Please share the price list, floor plans and EOI details.",

  /* Auto-open the enquiry popup after this many seconds (once per session). 0 disables. */
  popupDelaySeconds: 6,

  /* Re-open the popup this many seconds after the visitor closes it, until they enquire.
   * The Harbor reference does this about every 10 seconds. 0 = never re-open (default). */
  popupRepeatSeconds: 0,

  /* Consent on every form.
   * true  = required tick-box with consentText and a Privacy Policy link (Buildnest standard since 30 Nov 2026).
   * false = no tick-box, consentNotice shown as a plain line (how nambiarvillas.in works today). */
  consentCheckbox: true,
  consentText: "I agree to be contacted by Buildnest Realty Pvt Ltd about Nambiar Bannerghatta Villas by call, SMS, WhatsApp or email.",
  consentNotice: "By submitting, you agree to be contacted about Nambiar Bannerghatta Villas by call, SMS, WhatsApp or email.",
  privacyUrl: "privacy.html"
};
