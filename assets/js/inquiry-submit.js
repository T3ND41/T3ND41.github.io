/* Hanekom website -> Supabase inquiry queue (dual-sink + worker bridge, zero
   data loss).
   Primary sink: the NEW project's inquiry_queue table, written straight
   through the REST gateway with the public publishable key. Row Level
   Security allows anonymous INSERTs only, and a database trigger validates
   the payload and creates the customer/lead/quotation records. Works the
   moment the project's schema has been applied.
   Fallback sink: the original receive-inquiry edge function on the legacy
   project, so enquiries keep flowing while the new project is still being
   set up.
   Tertiary sink: the Cloudflare Worker "quote bridge" (hanekom-quote-bridge)
   receives the core customer fields of every submission as a best-effort,
   fire-and-forget copy, so the details survive even if both Supabase
   projects are unreachable at the same moment.
   Apps Script relay: every submission is also POSTed to the Hanekom Google
   Apps Script web app, which mails it to sales@hanekom.co.zm and
   hanekominnovationsltd@gmail.com straight from the Hanekom Google account
   AND appends it to the Quotations Google Sheet (one row per requested
   item). This is the Google Sheets backup path: it is fired before the
   queue attempts, so the Sheet and the emails keep receiving every
   quotation request even when both Supabase projects are down.
   Only browser-safe public credentials are used here. Never add a secret or
   service-role key to this file.
   If both queues cannot be reached (service outage, dead network), the
   visitor's typed details are offered back to them as prefilled email and
   WhatsApp backup routes, so an outage can never silently swallow an
   enquiry. */
(function () {
  'use strict';

  var PRIMARY_URL = 'https://kqcnyewlkludlvtocsze.supabase.co/rest/v1/inquiry_queue';
  var PRIMARY_KEY = 'sb_publishable_SA0fWl1XxGtoHm8x5FKMBw_BiObT-rN';
  var FALLBACK_URL = 'https://vpjqzatzzbbzdvlkkugg.supabase.co/functions/v1/receive-inquiry';
  var FALLBACK_KEY = 'sb_publishable_Dj0UAJSAV0otlXodWDg2bQ_Zn0wf5Ls';
  /* Tertiary sink: Cloudflare Worker "quote bridge". Set the full workers.dev
     URL of the worker here (https://hanekom-quote-bridge.<account-subdomain>
     .workers.dev). While it is empty the bridge is disabled and submissions
     rely on the two Supabase sinks plus the backup routes below. */
  var QUOTE_BRIDGE_URL = 'https://hanekom-quote-bridge.hanekominnovationsltd.workers.dev';
  /* Apps Script relay: the Hanekom Google Apps Script web app that emails
     every submission to both sales addresses and stores it in the
     Quotations Google Sheet. The URL and token live in ONE place —
     assets/js/whatsapp-gate.js (window.HANEKOM_RELAY) — so switching the
     relay on lights it up for the forms AND the WhatsApp gate together.
     While the values are empty the relay is disabled and submissions rely on
     the two Supabase sinks plus the backup routes below. */
  var RELAY = (typeof window.HANEKOM_RELAY === 'object' && window.HANEKOM_RELAY) || {};
  var APPS_SCRIPT_URL = RELAY.url || '';
  var APPS_SCRIPT_TOKEN = RELAY.token || '';

  function value(form, id) {
    var el = form.querySelector('#' + id);
    return el ? el.value.trim() : '';
  }

  function requestKey(type) {
    var suffix = '';
    try { suffix = crypto.randomUUID(); }
    catch (e) { suffix = Math.random().toString(36).slice(2); }
    return 'web-' + type + '-' + Date.now() + '-' + suffix;
  }

  function submissionKey(form, type, data) {
    var signature = JSON.stringify(data);
    var storageKey = 'hanekom_pending_' + type;
    var digest = window.crypto && window.crypto.subtle
      ? window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(signature))
        .then(function (bytes) {
          return Array.from(new Uint8Array(bytes)).map(function (b) {
            return b.toString(16).padStart(2, '0');
          }).join('');
        }) : Promise.resolve(null);
    return digest.catch(function () { return null; }).then(function (hash) {
      var pending = form.hanekomPending;
      try {
        if (!pending && hash) pending = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      } catch (e) {}
      if (!pending || pending.signature !== (hash || signature)) {
        pending = { signature: hash || signature, key: requestKey(type) };
      }
      form.hanekomPending = pending;
      if (hash) {
        try { sessionStorage.setItem(storageKey, JSON.stringify(pending)); } catch (e) {}
      }
      return pending.key;
    });
  }

  /* Canonical origin for every link that leaves the site in a message, so
     WhatsApp and email always point clients at hanekom.co.zm no matter which
     host is serving the page. */
  var SITE_ORIGIN = 'https://hanekom.co.zm';

  function productPageUrl(product) {
    return SITE_ORIGIN + '/' + String(product.url || '').replace(/^\//, '');
  }

  function productImageUrl(product) {
    return product.img ? SITE_ORIGIN + '/assets/cat/' + product.img + '.jpg' : '';
  }

  function quotationItems() {
    var basket = window.HanekomQuote && window.HanekomQuote.all
      ? window.HanekomQuote.all() : {};
    return Object.keys(basket).map(function (code) {
      var product = window.hanekomByCode ? window.hanekomByCode(code) : null;
      if (!product) return null;
      var selected = basket[code] || {};
      return {
        product_code: code,
        product_name: product.name,
        description: product.variant || '',
        quantity: Number(selected.q) || 1,
        unit: 'each',
        size: selected.s || '',
        colour: selected.c || '',
        selected_size: selected.s || '',
        selected_colour: selected.c || '',
        specifications: 'Website catalogue item: ' + code,
        product_url: productPageUrl(product),
        image_url: productImageUrl(product)
      };
    }).filter(Boolean);
  }

  function payload(form, type) {
    var isQuote = type === 'quotation';
    var preferred = (isQuote ? value(form, 'contactpref') : 'email').toLowerCase();
    if (preferred === 'phone call') preferred = 'phone';
    var items = isQuote ? quotationItems() : [];
    var details = isQuote ? value(form, 'details') : value(form, 'c-msg');
    var name = isQuote ? value(form, 'name') : value(form, 'c-name');
    var company = isQuote ? value(form, 'company') : value(form, 'c-company');
    var email = isQuote ? value(form, 'email') : value(form, 'c-email');
    var phone = isQuote ? value(form, 'phone') : value(form, 'c-phone');
    var town = isQuote ? value(form, 'town') : value(form, 'c-town');
    return {
      source: 'website',
      inquiry_type: type,
      full_name: name,
      company_name: company,
      email: email,
      phone: phone,
      whatsapp_number: phone,
      location: town,
      delivery_location: town,
      industry: isQuote ? value(form, 'industry') : '',
      preferred_channel: preferred || 'email',
      consent_to_contact: false,
      interest: items.length
        ? 'Quotation request for ' + items.length + (items.length === 1 ? ' product' : ' products')
        : details.slice(0, 240) || 'General procurement enquiry',
      message: details,
      notes: details,
      items: items,
      quotation_items: items,
      currency: 'ZMW',
      notification_targets: ['google_sheets', 'email', 'whatsapp'],
      notification_email: 'sales@hanekom.co.zm, hanekominnovationsltd@gmail.com',
      notification_emails: ['sales@hanekom.co.zm', 'hanekominnovationsltd@gmail.com'],
      notification_whatsapp: '260954263566',
      website_origin: location.origin,
      page_url: location.href
    };
  }

  function timedFetch(url, options, ms) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, ms);
    options.signal = controller.signal;
    return fetch(url, options).then(
      function (response) { clearTimeout(timer); return response; },
      function (error) { clearTimeout(timer); throw error; }
    );
  }

  /* Primary sink: one PostgREST insert. The database trigger validates the
     payload and processes the enquiry, and the inserted row is returned so
     the quotation reference can be shown to the visitor. */
  function postPrimary(data, key) {
    return timedFetch(PRIMARY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': PRIMARY_KEY,
        'Authorization': 'Bearer ' + PRIMARY_KEY,
        'x-request-key': key,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        request_key: key,
        source: 'website',
        inquiry_type: data.inquiry_type,
        payload: data
      })
    }, 15000).then(function (response) {
      /* 409 means the request key already exists: the enquiry was saved by
         an earlier attempt, so treat it as delivered. */
      if (response.status === 409) {
        return { ok: true, reference_number: '' };
      }
      return response.json().catch(function () { return null; }).then(function (rows) {
        if (!response.ok) {
          throw new Error(rows && rows.message ? rows.message : ('Save failed (' + response.status + ')'));
        }
        var row = Array.isArray(rows) && rows[0];
        if (!row) {
          /* 201 with no visible row: RLS hid the read-back, but the
             insert itself was accepted. Anything else is an unexpected
             envelope; let the fallback sink handle it. */
          if (response.ok && Array.isArray(rows) && rows.length === 0) {
            return { ok: true, reference_number: '' };
          }
          throw new Error('Unexpected queue response');
        }
        var result = row.processing_result || {};
        if (result.ok !== true) {
          throw new Error(result.error || 'The queue did not accept the enquiry');
        }
        return { ok: true, reference_number: result.reference_number || '' };
      });
    });
  }

  /* Fallback sink: the legacy edge function. */
  function postFallback(data) {
    return timedFetch(FALLBACK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'apikey': FALLBACK_KEY
      },
      body: JSON.stringify(data)
    }, 20000).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok || body.ok !== true || body.processed !== true) {
          throw new Error(body.error || body.message || ('Request failed (' + response.status + ')'));
        }
        return { ok: true, reference_number: body.reference_number || '' };
      });
    });
  }

  /* Tertiary sink: the quote-bridge Cloudflare Worker. Independent of both
     Supabase projects, so it is fired up-front on every submission — even if
     both queues are unreachable. Best-effort only: failures are swallowed so
     they can never block or duplicate the primary flow, and no alert() is
     shown because the form status and backup routes handle all user
     feedback. */
  function postQuoteBridge(data) {
    if (!QUOTE_BRIDGE_URL) return;
    try {
      fetch(QUOTE_BRIDGE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          /* The worker rejects requests with empty fields ("Missing
             required fields"), and the contact form has no town/industry
             inputs at all - so blanks are sent as an explicit value. */
          company: data.company_name || 'Not provided',   // 'Company / organisation'
          contact: data.full_name || 'Not provided',      // 'Contact person'
          email: data.email || 'Not provided',            // 'Email'
          phone: data.phone || 'Not provided',            // 'Phone / WhatsApp'
          town: data.location || 'Not provided',          // 'Town / site location'
          industry: data.industry || 'Not provided'       // 'Industry'
        })
      }).catch(function () {});
    } catch (e) {}
  }

  /* Apps Script relay: hands the full enquiry to the Hanekom web app, which
     (1) emails it to sales@hanekom.co.zm and hanekominnovationsltd@gmail.com
     and (2) appends it to the Quotations Google Sheet, one row per requested
     item. Sent as text/plain on purpose: JSON content-type would trigger a
     CORS preflight that Apps Script web apps cannot answer, while text/plain
     is a "simple request" that goes straight through. Fire-and-forget: the
     response is opaque and failures never disturb the primary flow. The
     request_key rides along so the Sheet dedup can drop duplicate copies
     later pushed by the Supabase sync worker for the same enquiry. */
  function postAppsScriptRelay(data) {
    if (!APPS_SCRIPT_URL || !APPS_SCRIPT_TOKEN) return;
    try {
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        keepalive: true,
        body: JSON.stringify({
          type: 'email_notification',
          token: APPS_SCRIPT_TOKEN,
          request_key: data.request_key || '',
          enquiry: {
            inquiry_type: data.inquiry_type,
            full_name: data.full_name || '',
            company_name: data.company_name || '',
            email: data.email || '',
            phone: data.phone || '',
            location: data.location || '',
            industry: data.industry || '',
            preferred_channel: data.preferred_channel || '',
            message: data.message || '',
            currency: 'ZMW',
            items: (data.items || []).map(function (it) {
              return {
                product_code: it.product_code || '',
                product_name: it.product_name || '',
                description: it.description || '',
                quantity: it.quantity || 1,
                unit: it.unit || 'each',
                selected_size: it.selected_size || '',
                selected_colour: it.selected_colour || '',
                specifications: it.specifications || '',
                product_url: it.product_url || '',
                image_url: it.image_url || ''
              };
            }),
            page_url: data.page_url || ''
          }
        })
      }).catch(function () {});
    } catch (e) {}
  }

  function status(form, kind, message) {
    var box = form.querySelector('[data-form-status]');
    if (!box) return;
    box.className = 'form-status ' + (kind || '');
    box.textContent = message;
    box.hidden = false;
  }

  /* ---- contact-info quality gate ----
     Sales needs usable details, so obvious junk ("asdf", "11111",
     "aaaa@aaa.aa", keyboard mash) is rejected before anything is sent.
     The rules are deliberately conservative: they block mash, near-empty
     and obviously fake input, not unusual-but-real names, companies,
     numbers or addresses. */
  function letters_(text) {
    return (String(text || '').match(/[A-Za-z]/g) || []).length;
  }

  function junkWord_(text) {
    var s = String(text || '').toLowerCase();
    if (!s) return false;
    if (/(.)\1{3,}/.test(s)) return true;                          /* aaaa, 1111 */
    if (/asdf|sdfg|dfgh|qwer|zxcv|uiop|hjkl|vbnm|123456|654321/.test(s)) return true; /* keyboard mash */
    var word = s.replace(/[^a-z]/g, '');
    return word.length >= 5 && !/[aeiou]/.test(word);              /* dfghj: no vowels */
  }

  function nameProblem_(text) {
    var words = String(text || '').trim().split(/\s+/);
    if (words.length < 2) return true;                             /* first + last name */
    var total = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w.length < 2 || !/^[A-Za-z][A-Za-z'.-]*$/.test(w) || junkWord_(w)) return true;
      total += letters_(w);
    }
    return total < 5;
  }

  function phoneProblem_(text) {
    var d = String(text || '').replace(/\D/g, '');
    if (d.length < 9 || d.length > 15) return true;                /* E.164-ish range */
    if (/^(.)\1+$/.test(d)) return true;                           /* all the same digit */
    if (/(.)\1{4,}/.test(d)) return true;                          /* 5+ repeated digits */
    var up = '0123456789', down = '9876543210';
    for (var i = 0; i + 7 <= d.length; i++) {                      /* 7-digit runs (6 can appear in real numbers) */
      var part = d.slice(i, i + 7);
      if (up.indexOf(part) >= 0 || down.indexOf(part) >= 0) return true;
    }
    return false;
  }

  function emailProblem_(text) {
    var m = /^([A-Za-z0-9._%+-]{2,})@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)$/
      .exec(String(text || '').trim());
    if (!m) return true;
    var parts = m[2].split('.');
    if (parts[parts.length - 1].length < 2) return true;
    return junkWord_(m[1]) || junkWord_(parts[0]);
  }

  /* Returns the first contact field that fails the quality gate, in the
     order the form asks for them: name, company, number, email, address. */
  function contactFieldProblem_(data) {
    if (nameProblem_(data.full_name)) {
      return { id: 'name', message: 'Please enter your full name \u2014 first and last name, letters only (e.g. Chanda Mwansa).' };
    }
    if (String(data.company_name || '').trim().length < 2 || letters_(data.company_name) < 2 ||
        junkWord_(data.company_name)) {
      return { id: 'company', message: 'Please enter your company or organisation name as it should appear on the quotation (e.g. Mopani Copper Mines).' };
    }
    if (phoneProblem_(data.phone)) {
      return { id: 'phone', message: 'Please enter a real contact number we can call or WhatsApp (e.g. +260 954 263 566).' };
    }
    if (emailProblem_(data.email)) {
      return { id: 'email', message: 'Please enter a valid business email address (e.g. purchasing@yourcompany.co.zm).' };
    }
    var addr = String(data.location || '').trim();
    if (addr.length < 4 || letters_(addr) < 3 || junkWord_(addr)) {
      return { id: 'town', message: 'Please enter the delivery address or site location (e.g. Plot 12, Nkana Road, Kitwe).' };
    }
    return null;
  }

  /* ---- offline backup routes ----
     The primary path is the encrypted queue above. When it cannot be
     reached, compose the exact same request into mailto: and wa.me: links
     so one tap hands it to sales by email or WhatsApp instead. Nothing is
     sent anywhere without the visitor tapping a link, and nothing here
     stores their details beyond what the form already holds. */
  var SALES_EMAIL = 'sales@hanekom.co.zm';
  var SALES_WHATSAPP = '260954263566';

  function backupText(data) {
    var kind = data.inquiry_type === 'quotation' ? 'quotation request' : 'enquiry';
    var lines = ['Website ' + kind + ' (sent from the backup route)', ''];
    if (data.items && data.items.length) {
      lines.push('Requested items:');
      data.items.forEach(function (item) {
        var spec = [item.selected_size, item.selected_colour].filter(Boolean).join(', ');
        lines.push('- ' + item.quantity + ' x ' + item.product_name + (spec ? ' (' + spec + ')' : ''));
        if (item.product_code) lines.push('  Catalogue code: ' + item.product_code);
        if (item.product_url) lines.push('  Product page: ' + item.product_url);
        if (item.image_url) lines.push('  Photo: ' + item.image_url);
      });
      lines.push('');
    }
    if (data.full_name) lines.push('Name: ' + data.full_name);
    if (data.company_name) lines.push('Company: ' + data.company_name);
    if (data.email) lines.push('Email: ' + data.email);
    if (data.phone) lines.push('Phone / WhatsApp: ' + data.phone);
    if (data.location) lines.push('Address: ' + data.location);
    if (data.industry) lines.push('Industry / sector: ' + data.industry);
    if (data.preferred_channel) lines.push('Preferred contact: ' + data.preferred_channel);
    if (data.message) lines.push('', 'Message:', data.message);
    return lines.join('\n');
  }

  function clearBackup(form) {
    var box = form.querySelector('[data-form-backup]');
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  function offerBackup(form, data) {
    var box = form.querySelector('[data-form-backup]');
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('data-form-backup', '');
      var statusBox = form.querySelector('[data-form-status]');
      if (statusBox && statusBox.parentNode) statusBox.parentNode.insertBefore(box, statusBox.nextSibling);
      else form.appendChild(box);
    }
    box.innerHTML = '';
    var text = backupText(data);
    var kind = data.inquiry_type === 'quotation' ? 'quotation request' : 'enquiry';
    var intro = document.createElement('p');
    intro.style.cssText = 'margin:.6rem 0 .5rem;font-size:.92rem;opacity:.85;';
    intro.textContent = 'Backup routes — hand the same details straight to sales if the queue stays unreachable:';
    box.appendChild(intro);
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:.6rem;';
    var mail = document.createElement('a');
    mail.className = 'btn';
    mail.href = 'mailto:' + SALES_EMAIL + '?subject=' +
      encodeURIComponent('Website ' + kind + ' — backup route') +
      '&body=' + encodeURIComponent(text);
    mail.textContent = 'Email the same details';
    var wa = document.createElement('a');
    wa.className = 'btn btn-primary';
    wa.href = 'https://wa.me/' + SALES_WHATSAPP + '?text=' + encodeURIComponent(text);
    wa.textContent = 'Send on WhatsApp';
    wa.target = '_blank';
    wa.rel = 'noopener';
    row.appendChild(mail);
    row.appendChild(wa);
    box.appendChild(row);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var forms = document.querySelectorAll('[data-supabase-inquiry]');
    forms.forEach(function (form) {
      var type = form.getAttribute('data-supabase-inquiry') || 'general';
      var isQuote = type === 'quotation';
      var button = form.querySelector('button[type="submit"]');
      if (button) button.textContent = isQuote ? 'Send quotation request' : 'Send enquiry';
      status(form, '', 'Your request will be saved securely in the Hanekom sales queue.');

      /* Contact form only: prefill from the remembered profile (the quote
         form manages its own remember-me store, which profile.js keeps in
         step), with an always-visible "edit saved details" escape hatch. */
      if (!isQuote && window.HanekomProfile) {
        var prefillIds = { 'c-name': 'full_name', 'c-company': 'company_name', 'c-phone': 'phone', 'c-email': 'email', 'c-town': 'location' };
        window.HanekomProfile.ready().then(function (saved) {
          if (!saved) return;
          var filled = false;
          Object.keys(prefillIds).forEach(function (id) {
            var el = form.querySelector('#' + id);
            if (el && !el.value.trim() && saved[prefillIds[id]]) {
              el.value = saved[prefillIds[id]];
              filled = true;
            }
          });
          if (!filled || form.querySelector('[data-profile-note]')) return;
          var note = document.createElement('p');
          note.className = 'hint';
          note.setAttribute('data-profile-note', '');
          note.style.marginTop = '.6rem';
          note.textContent = 'Filled from the details saved on this device. ';
          var edit = document.createElement('a');
          edit.href = '#c-name';
          edit.textContent = 'Edit saved details';
          edit.addEventListener('click', function (event) {
            event.preventDefault();
            window.HanekomProfile.clear();
            Object.keys(prefillIds).forEach(function (id) {
              var el = form.querySelector('#' + id);
              if (el) el.value = '';
            });
            if (note.parentNode) note.parentNode.removeChild(note);
            var first = form.querySelector('#c-name');
            if (first) { try { first.focus(); } catch (e) {} }
          });
          note.appendChild(edit);
          var grid = form.querySelector('.form-grid');
          if (grid && grid.parentNode) grid.parentNode.insertBefore(note, grid.nextSibling);
          else form.appendChild(note);
        });
      }

      form.addEventListener('submit', function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();

      if (form.hanekomSending) return;

      if (!form.checkValidity()) {
        form.reportValidity();
        status(form, 'warn', 'Please complete the required fields marked with an asterisk.');
        return;
      }

      /* Quality gate: reject obvious junk in the five contact fields before
         anything reaches the queues, the Google Sheet or the sales inbox. */
      var data = payload(form, type);
      var problem = contactFieldProblem_(data);
      if (problem) {
        status(form, 'error', problem.message);
        var bad = form.querySelector('#' + (isQuote ? problem.id : 'c-' + problem.id));
        if (bad) {
          bad.setAttribute('aria-invalid', 'true');
          try { bad.focus(); } catch (e) {}
          try { if (bad.scrollIntoView) bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        }
        return;
      }

      /* Remember these details on this device so the WhatsApp buttons never
         have to ask again (profile.js seals and re-validates before storing,
         and keeps the quote page's own remember-me store in step). */
      if (window.HanekomProfile) {
        window.HanekomProfile.save({
          full_name: data.full_name,
          company_name: data.company_name,
          phone: data.phone,
          email: data.email,
          location: data.location
        }).catch(function () {});
      }

      var original = button ? button.textContent : '';
      form.hanekomSending = true;
      if (button) { button.disabled = true; button.textContent = 'Sending securely...'; }
      status(form, 'busy', isQuote ? 'Saving your quotation request...' : 'Saving your enquiry...');

      var trap = form.querySelector('[name="botcheck"]');
      data.website = trap && trap.checked ? 'filled' : '';
      /* Hand the core customer fields to the quote-bridge worker right away
         as an independent third copy. */
      postQuoteBridge(data);
      submissionKey(form, type, data).then(function (key) {
        data.request_key = key;
        /* Email + Google Sheets relay via the Hanekom Apps Script. Fired
           before the queue attempts so the Sheet copy and the sales emails
           land even when both Supabase projects are unreachable. */
        postAppsScriptRelay(data);
        /* Try the new project first; on any failure fall through to the
           legacy queue so the enquiry still lands somewhere durable. */
        return postPrimary(data, key)
          .catch(function () { return postFallback(data); });
      })
      .then(function (result) {
        try {
          sessionStorage.removeItem('hanekom_pending_' + type);
          sessionStorage.setItem('hanekom_last_receipt', JSON.stringify({
            reference: (result && result.reference_number) || '', receivedAt: Date.now()
          }));
        } catch (e) {}
        form.hanekomPending = null;
        clearBackup(form);
        try { if (isQuote && window.HanekomQuote) window.HanekomQuote.clear(); } catch (e) {}
        status(form, '', 'Request received. Opening the confirmation page...');
        window.location.href = 'thank-you.html';
      })
      .catch(function () {
        form.hanekomSending = false;
        if (button) { button.disabled = false; button.textContent = original; }
        status(form, 'error', 'We could not reach the sales queue just now — our records service may be briefly offline. Your information is still here: please press Send again in a minute, or use a backup option below so your request reaches us either way.');
        offerBackup(form, data);
      });
      }, true);
    });
  });
})();
