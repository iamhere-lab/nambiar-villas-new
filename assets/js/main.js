/* Nambiar Ultra-Luxury Villas, Bannerghatta Road: page behaviour. Plain script, no build step. */
(function () {
  "use strict";

  var CFG = window.SS_CONFIG || {};
  var PREVIEW = window.SS_PREVIEW === true; /* set by the inline loader in <head> */
  var dl = (window.dataLayer = window.dataLayer || []);
  var doc = document;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  /* Same dataLayer event names as nambiarvillas.in, so the existing GTM triggers keep working. */
  function track(event, params) {
    var o = { event: event };
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) o[k] = params[k];
    dl.push(o);
  }
  function ss(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      sessionStorage.setItem(key, value);
    } catch (e) { return null; }
  }
  function ls(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  /* ---------- Contact details from config ---------- */
  if (CFG.phoneE164 && CFG.phoneDisplay) {
    $$(".js-phone").forEach(function (a) { a.href = "tel:" + CFG.phoneE164; a.hidden = false; });
    $$(".js-phone-text").forEach(function (s) { s.textContent = CFG.phoneDisplay; });
  }
  if (CFG.whatsappNumber) {
    var waHref = "https://wa.me/" + String(CFG.whatsappNumber).replace(/\D/g, "") + "?text=" + encodeURIComponent(CFG.whatsappMessage || "");
    $$(".js-whatsapp").forEach(function (a) { a.href = waHref; a.hidden = false; });
  }

  /* ---------- Attribution: UTM and click ids, kept for the session ---------- */
  var ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid", "msclkid"];
  var attr = {};
  try { attr = JSON.parse(ss("ss_attr") || "{}") || {}; } catch (e) { attr = {}; }
  var query = new URLSearchParams(location.search), freshAttr = false;
  ATTR_KEYS.forEach(function (k) {
    var v = query.get(k);
    if (v) { attr[k] = v.slice(0, 200); freshAttr = true; }
  });
  if (freshAttr || !attr.landing_page) {
    attr.landing_page = attr.landing_page || location.href.split("#")[0];
    attr.referrer = attr.referrer || doc.referrer || "";
    ss("ss_attr", JSON.stringify(attr));
  }

  var tpl = $("#lead-form-tpl"); /* only pages with a lead form carry this template */

  /* ---------- Visitor IP for the lead tracker (looked up once, when idle) ---------- */
  var ipAddress = "";
  if (!PREVIEW && window.fetch && tpl) {
    (window.requestIdleCallback || function (fn) { setTimeout(fn, 1500); })(function () {
      var ctl = "AbortController" in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 2500);
      fetch("https://api.ipify.org?format=json", { signal: ctl ? ctl.signal : undefined, cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) { ipAddress = (d && d.ip) || ""; })
        .catch(function () {})
        .then(function () { clearTimeout(timer); });
    });
  }

  /* ---------- Plans: locked until an enquiry is made ---------- */
  var hasLead = ss("ss_lead") === "1" || ls("ss_lead_done") === "1";
  var plans = $$(".plan");
  function unlockPlans() {
    plans.forEach(function (p) {
      var img = $("img", p);
      if (img && p.getAttribute("data-preview")) img.src = p.getAttribute("data-preview");
      p.classList.remove("is-locked");
    });
  }
  if (hasLead) unlockPlans();

  /* ---------- Lead forms ---------- */
  var INTENTS = {
    general: { title: "Get price and floor plans", button: "Get Price Sheet & Floor Plans" },
    price: { title: "Get the complete cost sheet", button: "Send Me the Cost Sheet" },
    floor_plan: { title: "Unlock the master plan and floor plans", button: "Unlock the Plans" },
    site_visit: { title: "Book your private site visit", button: "Reserve My Visit Slot" },
    callback: { title: "Request a call back", button: "Call Me Back" }
  };
  var modal = $("#enquiry-modal");
  var modalIntent = "general";
  var formTouched = false;
  var sending = false;

  function setError(form, name, message) {
    var field = form.elements[name];
    var box = $('[data-err="' + name + '"]', form);
    if (field && field.setAttribute) field.setAttribute("aria-invalid", message ? "true" : "false");
    if (name === "phone") { var tel = $(".tel", form); if (tel) tel.classList.toggle("is-invalid", !!message); }
    if (box) box.textContent = message || "";
  }

  function validate(form) {
    var ok = true, first = null;
    var name = form.elements.name.value.trim();
    var cc = form.elements.cc.value;
    var digits = form.elements.phone.value.replace(/\D/g, "");
    if (cc === "+91") {
      if (digits.length === 12 && digits.indexOf("91") === 0) digits = digits.slice(2);
      else if (digits.length === 13 && digits.indexOf("091") === 0) digits = digits.slice(3);
      else if (digits.length === 11 && digits.charAt(0) === "0") digits = digits.slice(1);
    }
    if (name.length < 2 || !/[A-Za-z\u0900-\u0D7F]/.test(name)) {
      setError(form, "name", "Please enter your name."); ok = false; first = first || form.elements.name;
    } else setError(form, "name", "");

    var phoneOk = cc === "+91" ? /^[6-9]\d{9}$/.test(digits) : /^\d{6,14}$/.test(digits);
    if (!phoneOk) {
      setError(form, "phone", cc === "+91" ? "Please enter a valid 10-digit Indian mobile number (starting 6 to 9)." : "Please enter a valid mobile number.");
      ok = false; first = first || form.elements.phone;
    } else setError(form, "phone", "");

    var email = form.elements.email ? form.elements.email.value.trim() : "";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError(form, "email", "Please enter a valid email address."); ok = false; first = first || form.elements.email;
    } else setError(form, "email", "");

    var consentBox = form.elements.consent;
    if (consentBox && !consentBox.checked) {
      setError(form, "consent", "Please tick the box so we can contact you about this enquiry."); ok = false; first = first || consentBox;
    } else setError(form, "consent", "");

    return { ok: ok, first: first, name: name, cc: cc, digits: digits, email: email };
  }

  function formIntent(formId) {
    if (formId === "modal") return modalIntent;
    return "site_visit"; /* hero and closing forms */
  }

  function newLeadId() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return "nn-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function afterSuccess(formId, intent, config, leadId) {
    hasLead = true;
    ss("ss_lead", "1");
    ls("ss_lead_done", "1");
    unlockPlans();
    track("lead_submit_success", { form_id: formId, intent: intent, configuration: config || "not_specified", lead_id: leadId });
    ss("psw_ty", leadId);
    if (CFG.thankYouUrl) location.assign(CFG.thankYouUrl);
  }

  function submitLead(form, formId) {
    if (sending) return;
    var status = $(".form-status", form);
    var button = $('button[type="submit"]', form);
    var label = $(".btn-label", button);
    status.textContent = ""; status.className = "form-status";

    var v = validate(form);
    if (!v.ok) {
      track("form_error", { form_id: formId });
      if (v.first) v.first.focus();
      return;
    }
    var intent = formIntent(formId);
    var config = form.getAttribute("data-config") || "";
    track("form_submit", { form_id: formId, intent: intent, configuration: config || "not_specified" });

    var leadId = newLeadId();
    var now = new Date().toISOString();
    var consentEl = $(".consent-text", form);
    var lead = {
      lead_id: leadId,
      project: "Nambiar Ultra-Luxury Villas Bannerghatta Road",
      developer: "Nambiar Builders",
      location: "Bilwaradahalli, off Bannerghatta Road, South Bengaluru",
      source: CFG.leadSource || "Website - Nambiar Bannerghatta Villas landing page",
      name: v.name,
      phone: v.cc + v.digits,
      email: v.email,
      country_code: v.cc,
      configuration: config,
      intent: intent,
      consent: true,
      consent_text: consentEl ? consentEl.textContent.trim() : "",
      consent_at: now,
      form_id: formId,
      page_url: location.href.split("#")[0],
      submitted_at: now,
      ip_address: ipAddress
    };
    ATTR_KEYS.concat(["landing_page", "referrer"]).forEach(function (k) { if (attr[k]) lead[k] = attr[k]; });

    /* Preview links and local files never send a lead: they only walk through the flow. */
    if (PREVIEW) {
      ss("ss_preview_lead", "1");
      afterSuccess(formId, intent, config, leadId);
      return;
    }
    if (!CFG.leadEndpoint) {
      console.warn("[NambiarBG] SS_CONFIG.leadEndpoint is empty, so the lead was NOT sent. Set it in assets/js/config.js.");
      track("lead_submit_error", { form_id: formId, reason: "no_endpoint" });
      status.className = "form-status is-error";
      status.textContent = "Online enquiries are not connected on this page yet.";
      return;
    }

    sending = true; button.disabled = true;
    var oldLabel = label.textContent; label.textContent = "Sending…";
    var ctl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    var opts = { method: "POST", signal: ctl ? ctl.signal : undefined };
    if ((CFG.leadEndpointMode || "form") === "form") {
      var body = new URLSearchParams();
      Object.keys(lead).forEach(function (k) { body.append(k, lead[k] == null ? "" : String(lead[k])); });
      opts.mode = "no-cors";
      opts.headers = { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" };
      opts.body = body.toString();
    } else {
      opts.headers = { "Content-Type": "application/json" };
      opts.body = JSON.stringify(lead);
    }
    fetch(CFG.leadEndpoint, opts).then(function (res) {
      clearTimeout(timer);
      if (res.type !== "opaque" && !res.ok) throw new Error("HTTP " + res.status);
      afterSuccess(formId, intent, config, leadId);
    }).catch(function (err) {
      clearTimeout(timer);
      console.error("[NambiarBG] lead submit failed", err);
      track("lead_submit_error", { form_id: formId, reason: "network_or_server" });
      sending = false; button.disabled = false; label.textContent = oldLabel;
      status.className = "form-status is-error";
      status.textContent = "Something went wrong sending your details. Please try again.";
    });
  }

  function buildForm(slot) {
    var formId = slot.getAttribute("data-form-id");
    var frag = tpl.content.cloneNode(true);
    $$("[id]", frag).forEach(function (el) { el.id = el.id.replace("tpl", "lf-" + formId); });
    $$("label[for]", frag).forEach(function (el) { el.htmlFor = el.htmlFor.replace("tpl", "lf-" + formId); });
    var form = $("form", frag);
    form.setAttribute("data-form-id", formId);

    /* Consent: tick-box (default) or a plain notice line, set in config. */
    var consentText = $(".consent-text", form);
    var privacyLink = $(".consent a", form);
    if (CFG.privacyUrl && privacyLink) privacyLink.href = CFG.privacyUrl;
    if (CFG.consentCheckbox === false) {
      var wrap = $(".consent", form), box = form.elements.consent;
      if (box) box.remove();
      consentText.textContent = CFG.consentNotice || consentText.textContent;
      wrap.classList.remove("consent"); wrap.classList.add("notice");
    } else if (CFG.consentText) {
      consentText.textContent = CFG.consentText;
    }

    var submitLabel = slot.getAttribute("data-submit-label");
    if (submitLabel) $(".btn-label", form).textContent = submitLabel;

    var flag = $(".flag", form), ccSel = form.elements.cc;
    ccSel.addEventListener("change", function () { flag.hidden = ccSel.value !== "+91"; });

    /* The popup places the cursor in the name field by itself, so focus alone is not a form start:
       the visitor has to click, tap or type. */
    var started = false;
    function touched() { formTouched = true; }
    form.addEventListener("pointerdown", touched);
    form.addEventListener("keydown", touched);
    form.addEventListener("input", function () {
      formTouched = true;
      if (!started) { started = true; track("form_start", { form_id: formId }); }
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); submitLead(form, formId); });
    slot.appendChild(frag);
  }
  if (tpl) $$(".js-form-slot").forEach(buildForm);

  /* ---------- Enquiry popup ---------- */
  function openEnquiry(intent, config, source) {
    if (!modal) return;
    modalIntent = INTENTS[intent] ? intent : "general";
    $("#modal-title").textContent = INTENTS[modalIntent].title;
    var form = $("form", modal);
    if (form) {
      $(".btn-label", form).textContent = INTENTS[modalIntent].button;
      if (config) form.setAttribute("data-config", config); else form.removeAttribute("data-config");
    }
    if (typeof modal.showModal === "function") { if (!modal.open) modal.showModal(); }
    else modal.setAttribute("open", "");
    if (window.matchMedia && window.matchMedia("(pointer:coarse)").matches) {
      /* On touch screens keep the keyboard down until the visitor taps a field. */
      var title = $("#modal-title");
      title.setAttribute("tabindex", "-1");
      title.focus({ preventScroll: true });
    }
    track("popup_open", { intent: modalIntent, source: source || "click" });
  }
  /* Closing plays the exit animation first, then really closes. */
  function closeDialog(d) {
    if (!d.open || d.classList.contains("is-closing")) return;
    var finish = function () {
      d.classList.remove("is-closing");
      if (typeof d.close === "function") d.close(); else d.removeAttribute("open");
    };
    if (calm) { finish(); return; }
    d.classList.add("is-closing");
    setTimeout(finish, 260);
  }
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (e.target === d || e.target.closest("[data-close]")) closeDialog(d);
    });
    d.addEventListener("cancel", function (e) { e.preventDefault(); closeDialog(d); }); /* Esc key */
  });

  /* Auto-open once per session; optionally re-open some seconds after each close (config). */
  var repeat = Number(CFG.popupRepeatSeconds), repeatTimer = null;
  if (modal) modal.addEventListener("close", function () {
    ss("ss_popup_seen", "1");
    if (!(repeat > 0) || hasLead) return;
    clearTimeout(repeatTimer);
    repeatTimer = setTimeout(function again() {
      if (hasLead) return;
      var typing = doc.activeElement && doc.activeElement.closest && doc.activeElement.closest("form");
      if ($("dialog[open]") || typing) { repeatTimer = setTimeout(again, 4000); return; }
      openEnquiry("site_visit", null, "auto_repeat");
    }, repeat * 1000);
  });

  var delay = Number(CFG.popupDelaySeconds);
  if (modal && delay > 0 && !hasLead && ss("ss_popup_seen") !== "1") {
    setTimeout(function () {
      if (hasLead || formTouched || ss("ss_popup_seen") === "1" || $("dialog[open]")) return;
      openEnquiry("site_visit", null, "auto");
    }, delay * 1000);
  }

  /* ---------- Lightbox ---------- */
  var lightbox = $("#lightbox"), lbImg = lightbox && $("img", lightbox), lbCap = lightbox && $("figcaption", lightbox);
  var lbItems = [], lbIndex = 0;
  function lbShow(i) {
    lbIndex = (i + lbItems.length) % lbItems.length;
    var el = lbItems[lbIndex];
    lbImg.src = el.getAttribute("data-full");
    lbImg.alt = lbCap.textContent = el.getAttribute("data-caption") || "";
    var many = lbItems.length > 1;
    $$(".lb-nav", lightbox).forEach(function (b) { b.hidden = !many; });
  }
  function openLightbox(group, el) {
    if (!lightbox) return;
    lbItems = $$('[data-lb="' + group + '"]').filter(function (n) { return !n.hidden && n.offsetParent !== null; });
    var i = lbItems.indexOf(el);
    lbShow(i < 0 ? 0 : i);
    if (typeof lightbox.showModal === "function") { if (!lightbox.open) lightbox.showModal(); }
    else window.open(el.getAttribute("data-full"), "_blank");
  }
  if (lightbox) {
    $(".lb-prev", lightbox).addEventListener("click", function () { lbShow(lbIndex - 1); });
    $(".lb-next", lightbox).addEventListener("click", function () { lbShow(lbIndex + 1); });
    lightbox.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") lbShow(lbIndex - 1);
      if (e.key === "ArrowRight") lbShow(lbIndex + 1);
    });
  }

  /* ---------- Clicks: CTAs, popups, plans, tiles ---------- */
  doc.addEventListener("click", function (e) {
    var cta = e.target.closest("[data-cta]");
    if (cta) track("cta_click", { cta_location: cta.getAttribute("data-cta"), cta_label: (cta.textContent || "").trim().slice(0, 60) });

    var opener = e.target.closest(".js-open-enquiry");
    if (opener) {
      e.preventDefault();
      openEnquiry(opener.getAttribute("data-intent") || "general", opener.getAttribute("data-config"), "click");
      return;
    }
    var planHit = e.target.closest(".js-plan");
    if (planHit) {
      var plan = planHit.closest(".plan");
      if (plan.classList.contains("is-locked")) openEnquiry("floor_plan", plan.getAttribute("data-config"), "plan");
      else openLightbox("plans", plan);
      return;
    }
    var tile = e.target.closest(".js-zoom");
    if (tile) openLightbox(tile.getAttribute("data-lb"), tile);
  });

  /* ---------- Mobile menu ---------- */
  var hdr = $(".hdr"), menuBtn = $(".menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = hdr.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".nav a").forEach(function (a) {
      a.addEventListener("click", function () { hdr.classList.remove("is-open"); menuBtn.setAttribute("aria-expanded", "false"); });
    });
  }

  /* ---------- Hero slides ---------- */
  var slides = $$(".slide"), dots = $$(".dots button"), slideIndex = 0, slideTimer = null;
  function loadSlide(s) {
    var img = $("img", s);
    if (img && img.getAttribute("data-src")) {
      if (img.getAttribute("data-srcset")) { img.srcset = img.getAttribute("data-srcset"); img.removeAttribute("data-srcset"); }
      img.src = img.getAttribute("data-src"); img.removeAttribute("data-src");
    }
  }
  function goSlide(i) {
    var prev = slides[slideIndex];
    slideIndex = (i + slides.length) % slides.length;
    loadSlide(slides[slideIndex]);
    if (prev && prev !== slides[slideIndex]) {
      prev.classList.add("is-leaving");
      setTimeout(function () { prev.classList.remove("is-leaving"); }, 1300);
    }
    slides.forEach(function (s, n) { s.classList.toggle("is-on", n === slideIndex); });
    dots.forEach(function (d, n) { if (n === slideIndex) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
    var tag = $(".hero-media > .img-tag");
    if (tag) tag.textContent = slides[slideIndex].getAttribute("data-tag") || "Artist's impression";
  }
  function startSlides() {
    if (calm || slides.length < 2) return;
    clearInterval(slideTimer);
    slideTimer = setInterval(function () { if (!doc.hidden) goSlide(slideIndex + 1); }, 5500);
  }
  dots.forEach(function (d, n) { d.addEventListener("click", function () { goSlide(n); startSlides(); }); });
  if (slides.length > 1) {
    window.addEventListener("load", function () {
      setTimeout(function () { slides.forEach(loadSlide); startSlides(); }, 1200);
    });
  }

  /* ---------- Gallery filter ---------- */
  var gal = $("#gal");
  $$("[data-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      $$("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      $$(".tile", gal).forEach(function (t) { t.hidden = f !== "all" && t.getAttribute("data-cat") !== f; });
      gal.classList.toggle("is-filtered", f !== "all");
      track("cta_click", { cta_location: "gallery_filter", cta_label: f });
    });
  });

  /* ---------- Location tabs and map ---------- */
  $$("[data-loc]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-loc");
      $$("[data-loc]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      $$(".loc-list li").forEach(function (li) { li.hidden = f !== "all" && li.getAttribute("data-cat").split(" ").indexOf(f) < 0; });
      track("cta_click", { cta_location: "location_tab", cta_label: f });
    });
  });
  var mapStage = $(".map-stage");
  $$("[data-map]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-map");
      $$("[data-map]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      var pic = $(".tile", mapStage), live = $(".map-live", mapStage);
      if (mode === "google" && !live) {
        live = doc.createElement("div"); live.className = "map-live"; live.style.cssText = "position:absolute;inset:0;background:#dfe5f0";
        if (PREVIEW) {
          live.innerHTML = '<p class="map-note">Google Maps loads here on the live site. Use Directions to open it now.</p>';
        } else {
          var frame = doc.createElement("iframe");
          frame.title = "Google Map of Bilwaradahalli, Bengaluru"; frame.loading = "lazy";
          frame.referrerPolicy = "no-referrer-when-downgrade";
          frame.src = mapStage.getAttribute("data-embed");
          live.appendChild(frame);
        }
        mapStage.appendChild(live);
      }
      if (live) live.hidden = mode !== "google";
      pic.hidden = mode === "google";
    });
  });

  /* ---------- FAQ: one answer open at a time ---------- */
  var faqItems = $$(".faq details");
  faqItems.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) faqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- Ticker: duplicate the list for a seamless loop ---------- */
  var track1 = $(".ticker-track ul");
  if (track1) {
    var copy = track1.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track1.parentNode.appendChild(copy);
  }

  /* ---------- Motion (follows the Harbor reference recording) ---------- */
  var canAnimate = !calm && "IntersectionObserver" in window;

  /* Key figures count up from zero the first time they are seen. */
  function showCount(el, value) {
    var text = value.toFixed(Number(el.getAttribute("data-dec") || 0));
    if (el.getAttribute("data-group")) text = Number(text).toLocaleString("en-IN");
    el.textContent = text + (el.getAttribute("data-suffix") || "");
  }
  function countUp(el) {
    var target = Number(el.getAttribute("data-count")), start = null;
    (function step(ts) {
      if (ts === undefined) { requestAnimationFrame(step); return; }
      if (start === null) start = ts;
      var k = Math.min(1, (ts - start) / 1500);
      showCount(el, target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })();
  }

  if (canAnimate) {
    doc.documentElement.classList.add("js-anim");
    var vh = window.innerHeight, narrow = window.innerWidth < 720;

    var counts = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { counts.unobserve(en.target); countUp(en.target); }
      });
    }, { threshold: 0.6 });
    $$("[data-count]").forEach(function (el) { counts.observe(el); });

    /* Reveal on entering the screen. Only elements that start below the fold are tagged,
       so nothing already visible is hidden and re-shown. Third value: stagger repeats every N items. */
    var REVEAL = [
      [".stats-in > div", "up"],
      [".sec-head > *, .about-copy > .eyebrow, .about-copy > .h2, .about-copy > p, .about-copy > .cta-row", "up"],
      [".feat li", "up"],
      [".hl li", "up", 4],
      [".price-row", "side"],
      [".price-foot", "up"],
      [".plan", "rise", 2],
      [".chips-h, .chips", "up"],
      ["#gallery .pills", "up"],
      [".gal .tile", "zoom", 4],
      [".loc-list li", "up"],
      [".req button", "up", 2],
      [".faq details, .faq .cta-row", "up"],
      [".close-card > div:first-child > *", "up"],
      [".steps li", "up"],
      [".fine", "up"]
    ];
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        reveal.unobserve(el);
        el.classList.add("in");
        var wait = 1100 + (Number(el.style.getPropertyValue("--i")) || 0) * 85;
        setTimeout(function () { /* hand the element back to its normal hover and layout styles */
          el.removeAttribute("data-rv"); el.classList.remove("in"); el.style.removeProperty("--i");
        }, wait);
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.06 });
    REVEAL.forEach(function (row) {
      var seen = [];
      $$(row[0]).forEach(function (el) {
        if (el.closest("dialog") || el.getBoundingClientRect().top < vh) return;
        var bucket = null;
        for (var b = 0; b < seen.length; b++) if (seen[b].parent === el.parentNode) bucket = seen[b];
        if (!bucket) { bucket = { parent: el.parentNode, n: 0 }; seen.push(bucket); }
        var i = bucket.n++, kind = row[1];
        if (kind === "side") kind = narrow ? "up" : (i % 2 ? "right" : "left");
        el.setAttribute("data-rv", kind);
        el.style.setProperty("--i", row[2] ? i % row[2] : Math.min(i, 7));
        reveal.observe(el);
      });
    });

    /* Scroll-linked motion: --p runs 0 to 1 as an element travels the first third of the screen. */
    var SCRUB = [
      [".about-pic", "tilt"], [".am-grid .tile", "scatter"],
      [".map-card", "tilt"], [".loc-card", "tilt"], [".dev", "grow"], [".close-card", "grow"]
    ];
    var scrubs = [];
    SCRUB.forEach(function (row) {
      $$(row[0]).forEach(function (el) {
        el.setAttribute("data-scrub", row[1]);
        scrubs.push({ el: el, top: 0, h: 0, p: -1, par: el.classList.contains("about-pic") });
      });
    });
    var heroEl = $(".hero"), heroH = 0, heroP = -1, lastY = window.scrollY, ticking = false;
    function docTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
    function measure() {
      vh = window.innerHeight;
      scrubs.forEach(function (o) { o.top = docTop(o.el); o.h = o.el.offsetHeight; });
      heroH = heroEl ? heroEl.offsetHeight : 0;
    }
    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function frame() {
      ticking = false;
      var y = window.scrollY;
      if (hdr) { /* glass once scrolled; hide on the way down, return on the way up */
        hdr.classList.toggle("is-glass", y > 12);
        if (!hdr.classList.contains("is-open")) {
          if (y > lastY + 4 && y > 560) hdr.classList.add("is-hidden");
          else if (y < lastY - 4 || y <= 560) hdr.classList.remove("is-hidden");
        }
      }
      lastY = y;
      if (heroEl && heroH) {
        var hp = clamp01(y / (heroH * 0.9));
        if (hp !== heroP) { heroP = hp; heroEl.style.setProperty("--hp", hp.toFixed(3)); }
      }
      scrubs.forEach(function (o) {
        var p = clamp01((y + vh - o.top) / (vh * 0.36));
        if (Math.abs(p - o.p) > 0.002) { o.p = p; o.el.style.setProperty("--p", p.toFixed(3)); }
        if (o.par) o.el.style.setProperty("--q", clamp01((y + vh - o.top) / (vh + o.h)).toFixed(3));
      });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    function remeasure() { measure(); onScroll(); }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", remeasure);
    window.addEventListener("load", remeasure);
    if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(doc.body);
    measure(); frame();

    /* Price rows lean toward the cursor (pointer devices only). */
    if (window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
      $$(".price-row").forEach(function (row) {
        var box = null;
        row.addEventListener("pointerenter", function () { box = row.getBoundingClientRect(); });
        row.addEventListener("pointermove", function (e) {
          if (!box || row.hasAttribute("data-rv")) return;
          var nx = ((e.clientX - box.left) / box.width - 0.5) * 2;
          var ny = ((e.clientY - box.top) / box.height - 0.5) * 2;
          row.style.transform = "perspective(1100px) rotateY(" + (nx * 4).toFixed(2) + "deg) rotateX(" + (-ny * 5).toFixed(2) + "deg)";
        });
        row.addEventListener("pointerleave", function () { row.style.transform = ""; box = null; });
      });
    }
  }
})();
