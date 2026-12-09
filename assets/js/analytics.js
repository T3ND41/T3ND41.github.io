/* Hanekom Innovations - first-party site analytics (cookie-free).
   Sends small event rows (page views, product views, searches, quote and
   WhatsApp actions) to the site_events table on the Hanekom Supabase
   project. Insert-only by design: the public key used here can WRITE an
   event but can never READ anything back.

   Privacy posture (matches privacy.html):
   - No cookies, no third-party trackers, nothing shared with ad networks.
   - visitor_id is a random string stored in the visitor's own browser.
   - When the visitor has remembered details (hn-profile-v1), a one-way
     SHA-256 hash of their phone number lets the owner link events to the
     customer record; the raw number is never stored in an event row.
   - Every call is wrapped in try/catch and every send is fire-and-forget:
     analytics can never break the website.

   Generated for the analytics-kit. Version: 20261123-a1. */
(function () {
  'use strict';

  var ENDPOINT = 'https://kqcnyewlkludlvtocsze.supabase.co/rest/v1/site_events';
  var API_KEY = 'sb_publishable_SA0fWl1XxGtoHm8x5FKMBw_BiObT-rN'; // public publishable key - same one used by inquiry-submit.js
  var VERSION = '20261123-a1';

  if (!API_KEY || API_KEY.indexOf('__HN') === 0) return; // not configured: stay silent

  /* ---------- tiny safe helpers ---------- */
  function storageGet(area, key) {
    try { return area.getItem(key); } catch (e) { return null; }
  }
  function storageSet(area, key, val) {
    try { area.setItem(key, val); } catch (e) { /* private mode */ }
  }
  function uid() {
    try { return crypto.randomUUID(); } catch (e) {
      return 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }
  }

  var VISITOR = storageGet(localStorage, 'hn-analytics-vid-v1') || uid();
  storageSet(localStorage, 'hn-analytics-vid-v1', VISITOR);
  var SESSION = storageGet(sessionStorage, 'hn-analytics-sid-v1') || uid();
  storageSet(sessionStorage, 'hn-analytics-sid-v1', SESSION);

  function deviceKind() {
    var ua = navigator.userAgent || '';
    if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet';
    if (/Mobi|iPhone|Android/i.test(ua)) return 'mobile';
    return 'desktop';
  }

  /* ---------- remembered profile -> industry + phone hash ---------- */
  var PROFILE = null;
  var PHONE_HASH = null;
  try {
    PROFILE = JSON.parse(storageGet(localStorage, 'hn-profile-v1') || '{}') || {};
  } catch (e) { PROFILE = {}; }

  function digitsOnly(s) { return String(s || '').replace(/[^0-9]/g, ''); }

  function sha16(text) {
    if (!window.crypto || !crypto.subtle || !digitsOnly(text)) return Promise.resolve(null);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(digitsOnly(text)))
      .then(function (buf) {
        var hex = '', bytes = new Uint8Array(buf), i;
        for (i = 0; i < bytes.length; i++) hex += ('0' + bytes[i].toString(16)).slice(-2);
        return hex.slice(0, 16);
      })
      .catch(function () { return null; });
  }

  /* ---------- sender ---------- */
  function send(eventType, fields) {
    if (!eventType) return;
    var row = {
      visitor_id: VISITOR,
      session_id: SESSION,
      event_type: String(eventType).slice(0, 40),
      product_code: (fields && fields.code ? String(fields.code).slice(0, 40) : null),
      value_text: (fields && fields.value ? String(fields.value).slice(0, 300) : null),
      page_path: location.pathname.slice(0, 300),
      referrer: (document.referrer || '').slice(0, 300),
      industry: (PROFILE && PROFILE.industry ? String(PROFILE.industry).slice(0, 80) : null),
      phone_hash: PHONE_HASH || null,
      device: deviceKind(),
      user_agent: (navigator.userAgent || '').slice(0, 200)
    };
    try {
      fetch(ENDPOINT, {
        method: 'POST',
        keepalive: true,
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(row)
      }).catch(function () { /* analytics must never surface */ });
    } catch (e) { /* ignore */ }
  }

  // Resolve the phone hash once, then kick off the page view.
  try {
    Promise.resolve(sha16(PROFILE && PROFILE.phone)).then(function (h) {
      PHONE_HASH = h;
      pageView();
    });
  } catch (e) { pageView(); }

  /* ---------- page_view: once per path per session ---------- */
  function pageView() {
    var flag = 'hn-px-' + location.pathname;
    if (storageGet(sessionStorage, flag)) return;
    storageSet(sessionStorage, flag, '1');
    send('page_view', null);
  }

  /* ---------- product_view: product detail pages only ---------- */
  function productView() {
    var pdp = document.querySelector('.pdp-info');
    if (!pdp) return;
    var btn = pdp.querySelector('[data-add]');
    var h1 = pdp.querySelector('h1');
    if (!btn) return;
    send('product_view', { code: btn.getAttribute('data-add'), value: h1 ? h1.textContent.trim() : null });
  }

  /* ---------- click + submit delegation (works on every page) ---------- */
  document.addEventListener('click', function (event) {
    try {
      var t = event.target;
      var add = t.closest ? t.closest('[data-add]') : null;
      if (add) {
        send('add_to_quote', { code: add.getAttribute('data-add') });
        return;
      }
      var wa = t.closest ? (t.closest('a[href*="wa.me"]') || t.closest('a[href^="/contact/brian"]')) : null;
      if (wa) {
        var card = wa.closest('[data-code]');
        var pdp = wa.closest('.pdp');
        var code = card ? card.getAttribute('data-code')
          : (pdp && pdp.querySelector('[data-add]')) ? pdp.querySelector('[data-add]').getAttribute('data-add')
          : null;
        send('whatsapp_click', { code: code });
        return;
      }
      var tel = t.closest ? t.closest('a[href^="tel:"]') : null;
      if (tel) { send('call_click', null); return; }
      var filter = t.closest ? t.closest('button.filter[data-cat]') : null;
      if (filter) { send('category_view', { value: filter.getAttribute('data-cat') }); }
    } catch (e) { /* ignore */ }
  }, true);

  document.addEventListener('submit', function (event) {
    try {
      var form = event.target;
      if (!form || !form.matches) return;
      if (form.id === 'quote-form') {
        var lines = 0;
        try {
          var basket = JSON.parse(storageGet(localStorage, 'hanekom_quote_v1') || '{}');
          lines = Object.keys(basket || {}).length;
        } catch (e) { /* ignore */ }
        send('quote_submit', { value: String(lines) + ' lines' });
        return;
      }
      if (form.id === 'contact-form') { send('contact_submit', null); return; }
      if (form.querySelector && form.querySelector('#hn-gate-name')) {
        /* The gate's optional sector select lives in the DOM at submit time;
           grab it so this and later events in the same tab carry industry.
           Session-memory only: the durable copy travels in the lead payload
           to customers.industry. */
        try {
          var ind = form.querySelector('#hn-gate-industry');
          if (ind && ind.value) PROFILE.industry = String(ind.value).slice(0, 80);
        } catch (e) { /* ignore */ }
        var flag = 'hn-gate-seen';
        if (!storageGet(sessionStorage, flag)) {
          storageSet(sessionStorage, flag, '1');
          send('gate_lead', null);
        }
      }
    } catch (e) { /* ignore */ }
  }, true);

  /* ---------- search capture (products page live search + homepage) ---------- */
  var sentSearches = {};
  function searchSent(text) {
    var key = (text || '').toLowerCase().trim();
    if (!key || key.length < 3) return false;
    if (sentSearches[key]) return false;
    sentSearches[key] = 1;
    return true;
  }
  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }
  var catalogueSearch = document.getElementById('search');
  if (catalogueSearch) {
    catalogueSearch.addEventListener('input', debounce(function () {
      var v = (catalogueSearch.value || '').trim();
      if (searchSent(v)) send('search', { value: v });
    }, 900));
  }
  var heroForm = document.querySelector('.hero-search');
  if (heroForm) {
    heroForm.addEventListener('submit', function () {
      try {
        var input = heroForm.querySelector('input[name="q"]');
        var v = input ? (input.value || '').trim() : '';
        if (searchSent(v)) send('search', { value: v });
      } catch (e) { /* ignore */ }
    });
  }

  /* ---------- search that LANDED here (?q=... deep link) ----------
     site.js reads products.html?q=... itself and fills the search box
     programmatically, which fires no input event - so the term would be
     lost without this. sessionStorage flag keeps a page refresh from
     counting the same search twice. */
  try {
    var qParam = new URLSearchParams(location.search).get('q');
    if (qParam) {
      var qv = qParam.trim();
      if (searchSent(qv) && !storageGet(sessionStorage, 'hn-sq-' + qv.toLowerCase())) {
        storageSet(sessionStorage, 'hn-sq-' + qv.toLowerCase(), '1');
        send('search', { value: qv });
      }
    }
  } catch (e) { /* ignore */ }

  /* ---------- run ---------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', productView);
  } else {
    productView();
  }
})();
