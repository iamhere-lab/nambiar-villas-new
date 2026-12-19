/* Decides whether this visit is live or a preview, then loads Google Tag Manager and Microsoft Clarity
 * on live hosts only. Inlined into the <head> of every page by build.py. */
(function () {
  var c = window.SS_CONFIG || {}, h = location.hostname;
  var live = c.liveHosts && c.liveHosts.length
    ? c.liveHosts.indexOf(h) > -1
    : !(window.SS_FORCE_PREVIEW || location.protocol === "file:" || !h || /^(localhost|127\.0\.0\.1)$/.test(h) ||
        /(^|\.)(claude\.ai|claude\.com|claudeusercontent\.com|anthropic\.com)$/.test(h));
  window.SS_PREVIEW = !live;
  var dl = (window.dataLayer = window.dataLayer || []);
  if (!live) return;

  if (c.gtmId) {
    /* gtag() and its "js" call come from the snippet supplied for this container; the gtm.start event is
     * what Google's standard Tag Manager snippet sends before the container loads. */
    window.gtag = window.gtag || function () { dl.push(arguments); };
    dl.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    window.gtag("js", new Date());
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(c.gtmId);
    document.head.appendChild(g);
  }

  if (c.clarityId) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    var m = document.createElement("script");
    m.async = true;
    m.src = "https://www.clarity.ms/tag/" + encodeURIComponent(c.clarityId);
    document.head.appendChild(m);
    /* Mirror form, lead and contact events from the dataLayer into Clarity so recordings can be filtered by them. */
    var E = /^(form_|lead_|popup_|cta_click|brochure_download|phone_click|whatsapp_click|email_click|click_call|click_whatsapp)/;
    var wrap = function () {
      if (dl.push && dl.push.__clarity) return;
      var p = dl.push;
      var f = function () {
        for (var k = 0; k < arguments.length; k++) {
          var o = arguments[k];
          if (o && typeof o.event === "string" && E.test(o.event)) { try { window.clarity("event", o.event); } catch (e) {} }
        }
        return p.apply(dl, arguments);
      };
      f.__clarity = 1;
      dl.push = f;
    };
    wrap();
    window.addEventListener("load", wrap);
    var n = 0, t = setInterval(function () { wrap(); if (++n > 10) clearInterval(t); }, 1000);
  }
})();
