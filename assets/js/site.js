/* Hanekom Innovations — site behaviour
   - mobile nav
   - quote basket (localStorage, degrades gracefully)
   - catalogue rendering, filtering and search
   No build step, no dependencies. */

(function () {
  'use strict';

  // Everything contactable comes from site.config.json via config.js, so a
  // number is changed in one place. The fallbacks only matter if config.js
  // failed to load, in which case the links still work.
  var CFG = window.HANEKOM_CONFIG || {};
  var WA = (CFG.wa && CFG.wa.main && CFG.wa.main.number) || '260954263566';
  // guarded: this file is also required under Node at build time, where
  // `location` does not exist
  // Shared links ALWAYS carry the canonical domain, whichever host happens to
  // be serving the page (Cloudflare Pages, the GitHub Pages mirror or a local
  // preview), so a client never sees or shares a mirror or staging URL.
  var SITE = 'https://hanekom.co.zm/';
  var KEY = 'hanekom_quote_v1';

  /* ---------------- storage (safe) ----------------
     A basket line is { q: quantity, s: size, c: colour }. Everything that
     reaches this object can come from a URL a stranger sent the visitor, so
     every field is bounded and normalised on the way IN — one place, not at
     each of the dozen places that later read it. Nothing here is ever trusted
     because it came out of localStorage; localStorage is attacker-writable the
     moment any script runs on the origin. */
  var MAX_LINES = 200;          // more than any real PPE order line count
  var MAX_QTY   = 100000;
  var MAX_TEXT  = 40;           // longest legitimate size or colour label

  // A size or colour is only ever accepted if the catalogue actually offers
  // it for that product. Free text is not stored — the quote form has a
  // requirement-details box for anything unusual, and that field is sent as
  // text, never rendered back into the page as markup.
  function optValues(p, key) {
    var out = [];
    (p && p.opts || []).forEach(function (o) {
      if (o.key === key) out = out.concat(o.values);
    });
    return out;
  }
  // String() itself can throw — { toString: 1 } and objects with a hostile
  // valueOf both raise "Cannot convert object to primitive value". A stored
  // basket is attacker-writable, so even the coercion has to be safe: one
  // throw in here would take down every page that paints the quote count.
  function str(v) {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return '' + v;
    try { return String(v); } catch (e) { return ''; }
  }

  function cleanLine(p, v) {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) v = { q: v };  // v1: a bare string
    var n = parseInt(str(v.q).replace(/[^0-9]/g, ''), 10);
    var s = str(v.s).slice(0, MAX_TEXT);
    var c = str(v.c).slice(0, MAX_TEXT);
    return {
      q: isFinite(n) && n > 0 ? Math.min(n, MAX_QTY) : 1,
      s: optValues(p, 'size').indexOf(s) > -1 ? s : '',
      c: optValues(p, 'colour').indexOf(c) > -1 ? c : ''
    };
  }

  // Pages such as Contact and the PPE guides deliberately do not download
  // products.js. They still need to show the number of saved quote lines.
  // Keep a bounded, non-rendered copy of those lines until a catalogue page
  // can validate size and colour against the actual product options.
  function cleanPortableLine(v) {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) v = { q: v };
    var n = parseInt(str(v.q).replace(/[^0-9]/g, ''), 10);
    return {
      q: isFinite(n) && n > 0 ? Math.min(n, MAX_QTY) : 1,
      s: str(v.s).slice(0, MAX_TEXT),
      c: str(v.c).slice(0, MAX_TEXT)
    };
  }

  var mem = null;                              // fallback when storage is blocked
  function read() {
    if (mem) return mem;
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (e) { return (mem = {}); }
    var parsed;
    try { parsed = raw ? JSON.parse(raw) : {}; } catch (e) { parsed = {}; }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) parsed = {};
    var out = {};
    Object.keys(parsed).slice(0, MAX_LINES).forEach(function (code) {
      var p = byCode(code);
      // No catalogue on this page is different from an unknown catalogue
      // code. Preserve the line for the badge; product/quote pages load the
      // catalogue and apply the stricter cleanLine validation.
      out[code] = p ? cleanLine(p, parsed[code]) : cleanPortableLine(parsed[code]);
    });
    return out;
  }
  function write(obj) {
    mem = obj;
    try { window.localStorage.setItem(KEY, JSON.stringify(obj)); } catch (e) { /* private mode, or quota */ }
    paintCount();
    document.dispatchEvent(new CustomEvent('quote:change'));
  }

  var api = {
    all: read,
    count: function () { return Object.keys(read()).length; },
    line: function (code) { return read()[code] || null; },
    add: function (code, v) {
      var p = byCode(code); if (!p) return;
      var b = read();
      if (Object.keys(b).length >= MAX_LINES && !(code in b)) return;
      b[code] = cleanLine(p, v != null ? v : (b[code] || {}));
      write(b);
    },
    remove: function (code) { var b = read(); delete b[code]; write(b); },
    set: function (code, field, value) {
      var p = byCode(code); if (!p) return;
      var b = read(); if (!(code in b)) return;
      var next = { q: b[code].q, s: b[code].s, c: b[code].c };
      next[field] = value;
      b[code] = cleanLine(p, next);
      write(b);
    },
    setQty: function (code, q) { api.set(code, 'q', q); },
    clear: function () { write({}); }
  };
  window.HanekomQuote = api;

  /* ---------------- helpers ---------------- */
  function money(n) {
    return n.toLocaleString('en-ZM', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  window.hanekomMoney = money;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Every page that builds markup from data uses this one function. There is
  // no second, weaker escaper anywhere in the site.
  window.hanekomEsc = esc;

  function byCode(code) {
    var list = window.HANEKOM_PRODUCTS || [];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    return null;
  }
  window.hanekomByCode = byCode;

  function waLink(text) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
  }
  window.hanekomWa = waLink;

  function absolute(path) {
    return String(SITE).replace(/\/$/, '') + '/' + String(path).replace(/^\//, '');
  }
  window.hanekomAbs = absolute;

  // A wa.me link carries text only — it cannot attach an image. So the message
  // carries the product page URL (WhatsApp renders a preview card from that
  // page's og:image, which is the product photo) and the direct image URL as a
  // fallback. The recipient can always identify the exact item.
  function waProduct(p, qty) {
    var v = (qty && typeof qty === 'object') ? qty : { q: qty || '', s: '', c: '' };
    var lines = [
      'Hello Hanekom, please quote me on:',
      '',
      p.name + (p.variant ? ' (' + p.variant + ')' : ''),
      'Quantity needed: ' + (v.q || ''),
      'Size requested: ' + (v.s || ''),
      'Colour requested: ' + (v.c || ''),
      '',
      'Product page: ' + absolute(p.url),
      'Photo: ' + absolute('assets/cat/' + p.img + '.jpg')
    ];
    return waLink(lines.join('\n'));
  }
  window.hanekomWaProduct = waProduct;

  /* ---------------- header ---------------- */
  function paintCount() {
    var n = api.count();
    document.querySelectorAll('[data-quote-count]').forEach(function (el) {
      el.textContent = n;
      var pill = el.closest('.quote-pill');
      if (pill) pill.style.display = n ? '' : '';
    });
  }

  function initNav() {
    var t = document.querySelector('.nav-toggle');
    var l = document.querySelector('.nav-links');
    if (!t || !l) return;
    t.addEventListener('click', function () {
      var open = l.classList.toggle('open');
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    // mark current page
    var here = navSlug(location.pathname);
    l.querySelectorAll('a').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href && href.indexOf('#') < 0 && navSlug(href) === here) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------------- product card ---------------- */
  function card(p) {
    var inBasket = p.code in read();
    var wa = waProduct(p, '');
    return '' +
      '<article class="product" data-cat="' + p.cat + '" data-code="' + esc(p.code) + '" ' +
      'data-search="' + esc((p.code + ' ' + p.name + ' ' + (p.variant || '') + ' ' + p.brand + ' ' + p.desc + ' ' + p.tag).toLowerCase()) + '">' +
        '<div class="ph">' +
          '<a class="ph-link" href="' + p.url + '" aria-label="' + esc(p.name) + ' details"></a>' +
          (p.imgNote ? '<span class="ph-note" title="' + esc(p.imgNote) + '">' +
            (/packaging/i.test(p.imgNote) ? 'packaging shown' : 'representative image') + '</span>' : '') +
          '<picture>' +
            '<source srcset="assets/cat/' + p.img + '-400.webp 400w, assets/cat/' + p.img + '-1200.webp 1200w" sizes="(max-width: 600px) 178px, (max-width: 900px) 240px, 280px" type="image/webp">' +
            '<img src="assets/cat/' + p.img + '-400.webp" alt="' + esc(p.name) + (p.variant ? ' — ' + esc(p.variant) : '') + '" loading="lazy" decoding="async" fetchpriority="low" width="400" height="400">' +
          '</picture>' +
          /* quote actions live on the photo plate; body stays name + brand */
          '<div class="foot">' +
            '<span style="display:flex;gap:.4rem">' +
              '<a class="btn btn-sm btn-ghost card-wa" href="' + wa + '" target="_blank" rel="noopener" aria-label="WhatsApp about ' + esc(p.code) + '">WhatsApp</a>' +
              '<button type="button" class="add-btn' + (inBasket ? ' added' : '') + '" data-add="' + esc(p.code) + '">' +
                (inBasket ? 'Edit selection' : 'Add to quote') + '</button>' +
            '</span>' +
          '</div>' +
        '</div>' +
        '<div class="pb">' +
          '<span class="tag">' + esc(p.tag) + '</span>' +
          '<h3><a href="' + p.url + '">' + esc(p.name) + '</a></h3>' +
          '<p class="brand">' + esc(p.brand) + '</p>' +
        '</div>' +
      '</article>';
  }
  window.hanekomCard = card;


  /* Public catalogue policy: prices are supplied only on a written quotation.
     This also cleans legacy pre-rendered cards and shared footers on every page. */
  function applyPublicCataloguePolicy() {
    document.querySelectorAll('.price, .pdp-price, .b-total, .code, .qp-code').forEach(function (el) { el.remove(); });
    document.querySelectorAll('.pdp-spec > div').forEach(function (row) {
      var label = row.querySelector('dt');
      if (label && /^product code$/i.test(label.textContent.trim())) row.remove();
    });
    document.querySelectorAll('.sec-head').forEach(function (head) {
      var eyebrow = head.querySelector('.eyebrow');
      if (eyebrow && /^complete price index$/i.test(eyebrow.textContent.trim())) {
        var table = head.nextElementSibling;
        if (table && table.classList.contains('table-wrap')) table.remove();
        head.remove();
      }
    });
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var nodes = [], node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (textNode) {
      var value = textNode.nodeValue;
      if (!value || !value.trim()) return;
      value = value.replace(/P\.?\s*O\.?\s*Box\s*21600,?\s*Kitwe,?\s*Zambia/gi,
        'Delivery available countrywide across Zambia');
      value = value.replace(/See 45 PPE lines with prices/gi, 'See 45 PPE product lines');
      value = value.replace(/Forty-five priced lines/gi, 'Forty-five product lines');
      value = value.replace(/Prices in ZMW are indicative[^.]*\./gi,
        'Request a written quotation for current pricing.');
      value = value.replace(/product codes/gi, 'product names');
      value = value.replace(/product code/gi, 'product name');
      // Safety net: no price figure may ever reach the screen. Sources are
      // clean; this catches anything a future edit reintroduces.
      value = value.replace(/ZMW\s*[0-9][0-9,.]*/gi, 'on quotation');
      textNode.nodeValue = value;
    });
  }

  /* Plain-language catalogue search.
     Buyers often know the hazard (dust, noise, rain, height) or a familiar
     name (overalls, helmet, gum boots), not the catalogue term. These groups
     add those intentions to each product without changing its public copy. */
  var SEARCH_INTENTS = {
    workwear: 'work suit worksuit overalls overall boiler suit uniform clothes clothing protective clothing coverall coveralls body protection work clothes',
    hivis: 'high visibility hi vis hivis reflective reflector visibility vest traffic road roadside night low light be seen jacket cold winter warm',
    hand: 'hand hands glove gloves grip cut resistant sharp metal handling welding heat hand protection',
    respiratory: 'breathing breath lungs lung mask masks face mask dust dusty smoke fumes particles particulate respirator respiratory protection ffp2 ffp3',
    eye: 'eye eyes glasses goggles spectacles face shield visor sparks grinding welding splash eye protection face protection',
    head: 'head helmet helmets hardhat hard hat safety helmet falling objects impact head protection',
    hearing: 'ear ears hearing noise noisy loud sound earmuff earmuffs ear muff ear muffs earplug earplugs ear plug ear plugs',
    foot: 'foot feet shoe shoes boot boots safety boot steel toe toe cap footwear gumboot gumboots gum boot gum boots rubber boot waterproof rain wet mud',
    gumboots: 'foot feet boot boots gumboot gumboots gum boot gum boots rubber boot rubber boots waterproof water resistant rain wet muddy mud wash down farm farming',
    body: 'body leg legs apron aprons spat spats gaiter gaiters welding sparks heat coverall coveralls disposable splash chemical',
    harness: 'height heights high roof roofing scaffold scaffolding climbing tower fall falling fall arrest body harness safety harness working at height',
    lanyards: 'height heights lanyard lanyards rope connector karabiner carabiner tool tether dropped objects energy absorber scaffold fall protection',
    srl: 'height heights lifeline life line retractable block inertia reel fall arrester fall arrest roof scaffold climbing working at height'
  };
  var SEARCH_PHRASES = {
    'acid': 'chemical chemicals splash corrosion resistant workwear worksuit',
    'chemical': 'acid splash resistant workwear worksuit gloves goggles',
    'fire': 'flame heat hot welding fire resistant retardant workwear worksuit',
    'flame': 'fire heat hot welding resistant retardant workwear worksuit',
    'welding': 'welder sparks heat fire gloves helmet shield mask workwear',
    'construction': 'hard hat helmet boots gloves vest harness height',
    'mining': 'boots gumboots hard hat helmet respirator mask hearing vest workwear harness',
    'rain': 'wet waterproof gumboot gumboots boots jacket',
    'dust': 'mask respirator respiratory breathing particles ffp2 ffp3',
    'noise': 'hearing ear earmuff earmuffs earplug earplugs',
    'loud': 'noise hearing ear earmuff earmuffs earplug earplugs',
    'height': 'harness lanyard lifeline fall arrest retractable block scaffold roof climbing',
    'fall': 'harness lanyard lifeline arrester height scaffold roof climbing',
    'sharp': 'cut resistant gloves hand protection',
    'visibility': 'reflective high vis hivis vest traffic road night',
    'cold': 'winter warm jacket outerwear'
  };

  function searchNormalise(value) {
    return str(value).toLowerCase().replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, '').replace(/\s+/g, ' ');
  }
  function editDistance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    var row = [], prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      row = [i];
      for (j = 1; j <= b.length; j++) {
        row[j] = Math.min(row[j - 1] + 1, prev[j] + 1,
          prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      prev = row;
    }
    return prev[b.length];
  }
  function searchHaystack(p) {
    var base = [p.code, p.name, p.variant, p.brand, p.desc, p.tag, SEARCH_INTENTS[p.cat] || ''].join(' ');
    var n = searchNormalise(base);
    Object.keys(SEARCH_PHRASES).forEach(function (term) {
      if ((' ' + n + ' ').indexOf(' ' + term + ' ') > -1) n += ' ' + SEARCH_PHRASES[term];
    });
    return n;
  }
  function searchScore(p, query) {
    var q = searchNormalise(query);
    if (!q) return 1;
    var hay = searchHaystack(p);
    if ((' ' + hay + ' ').indexOf(' ' + q + ' ') > -1) return 100;
    var stop = ['a','an','and','for','from','in','my','of','on','the','to','with','area','areas','work','working','need','protection'];
    var needles = q.split(' ').filter(function (x, i, all) {
      return x.length > 1 && stop.indexOf(x) < 0 && all.indexOf(x) === i;
    });
    var words = hay.split(' '), hits = 0;
    needles.forEach(function (needle) {
      if (words.indexOf(needle) > -1) { hits++; return; }
      if (needle.length < 4) return;
      var close = words.some(function (word) {
        return word.length >= 4 && Math.abs(word.length - needle.length) <= 1 && editDistance(word, needle) <= 1;
      });
      if (close) hits += .72;
    });
    return needles.length ? hits / needles.length : 0;
  }
  window.hanekomSearchScore = searchScore;
  window.hanekomSearchHaystack = searchHaystack;

  /* ---------------- site-wide PPE search ---------------- */
  function initGlobalSearch() {
    if (document.querySelector('.site-search-strip')) return;
    var header = document.querySelector('.site-header');
    if (!header) return;
    var links = header.querySelector('.nav-links');
    var strip = document.createElement('div');
    strip.className = 'site-search-strip';
    strip.id = 'site-search-panel';
    strip.hidden = true;
    strip.innerHTML =
      '<form action="products.html" method="get" role="search" aria-label="Search PPE from any page">' +
        '<label for="global-ppe-search">Search PPE, hazards or tasks</label>' +
        '<input type="search" id="global-ppe-search" name="q" placeholder="Try: dust mask, welding, loud area, boots for rain&hellip;" autocomplete="off" spellcheck="true" required>' +
        '<button type="submit" aria-label="Search PPE catalogue">Search</button>' +
      '</form>';
    header.insertAdjacentElement('afterend', strip);
    if (!links) return;
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'nav-search-trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', strip.id);
    trigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.7"></circle><path d="m16 16 5 5"></path></svg><span>Search</span>';
    var quote = links.querySelector('.quote-pill');
    links.insertBefore(trigger, quote || null);
    var input = strip.querySelector('input');
    function closeSearch() {
      strip.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.classList.remove('is-open');
    }
    trigger.addEventListener('click', function () {
      var open = strip.hidden;
      strip.hidden = !open;
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      trigger.classList.toggle('is-open', open);
      if (open) setTimeout(function () { input.focus(); }, 0);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !strip.hidden) { closeSearch(); trigger.focus(); }
    });
  }

  /* ---------------- catalogue page ---------------- */
  function initCatalogue() {
    var grid = document.getElementById('product-grid');
    if (!grid) return;

    var products = window.HANEKOM_PRODUCTS || [];
    var cats = window.HANEKOM_CATEGORIES || [];
    var state = { cat: 'all', q: '' };

    // filter buttons
    var fbox = document.getElementById('filters');
    if (fbox) {
      var html = '<button type="button" class="filter" data-cat="all" aria-pressed="true">All products <span style="opacity:.6">(' + products.length + ')</span></button>';
      cats.forEach(function (c) {
        var n = products.filter(function (p) { return p.cat === c.id; }).length;
        if (!n) return;
        html += '<button type="button" class="filter" data-cat="' + c.id + '" aria-pressed="false">' + esc(c.name) + ' <span style="opacity:.6">(' + n + ')</span></button>';
      });
      fbox.innerHTML = html;
      fbox.addEventListener('click', function (e) {
        var b = e.target.closest('.filter'); if (!b) return;
        state.cat = b.dataset.cat;
        fbox.querySelectorAll('.filter').forEach(function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        render();
      });
    }

    var search = document.getElementById('search');
    if (search) {
      var t = null;
      search.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          state.q = search.value.trim();
          render();
        }, 140);
      });
    }

    // A homepage search arrives as products.html?q=plain+language+request.
    // Populate the catalogue field and apply the same intent-aware matching.
    var query = '';
    try { query = new URLSearchParams(location.search).get('q') || ''; } catch (e) {}
    if (query && search) {
      state.q = query.trim();
      search.value = state.q;
    }

    function matches(p) {
      if (state.cat !== 'all' && p.cat !== state.cat) return false;
      if (!state.q) return true;
      return searchScore(p, state.q) >= .6;
    }

    /* Category section markup — identical to the pre-rendered structure in
       products.html so crawlers, no-JS visitors and JS re-renders agree.
       Each category gets its own independent horizontal shelf carousel. */
    var SHELF_PREV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
    var SHELF_NEXT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    var SHELF_AUTO_MS = '5000';

    function sectionFor(c, list) {
      return '' +
        '<section class="cat-sec" data-cat="' + c.id + '">' +
          '<header class="cat-head"><h2>' + esc(c.name) + '</h2>' +
          (c.blurb ? '<p>' + esc(c.blurb) + '</p>' : '') + '</header>' +
          '<div class="shelf-wrap" data-auto="' + SHELF_AUTO_MS + '">' +
            '<button type="button" class="shelf-btn shelf-prev" aria-label="Scroll ' + esc(c.name) + ' products left">' + SHELF_PREV_SVG + '</button>' +
            '<div class="product-grid shelf" role="region" tabindex="0" aria-label="' + esc(c.name) + ' products - scroll the items left or right">' +
              list.map(card).join('') +
            '</div>' +
            '<button type="button" class="shelf-btn shelf-next" aria-label="Scroll ' + esc(c.name) + ' products right">' + SHELF_NEXT_SVG + '</button>' +
          '</div>' +
        '</section>';
    }

    function render() {
      var list = products.filter(matches);
      var counter = document.getElementById('result-count');
      if (counter) counter.textContent = list.length + (list.length === 1 ? ' product' : ' products');

      if (state.q) {
        /* search results stay a flat, ranked grid exactly as before */
        list.sort(function (a, b) { return searchScore(b, state.q) - searchScore(a, state.q); });
        grid.setAttribute('aria-label', 'Products matching ' + state.q + ', most relevant first');
        grid.className = 'product-grid';
        grid.innerHTML = list.length
          ? list.map(card).join('')
          : '';
      } else {
        /* browse mode: one horizontal carousel per category */
        grid.removeAttribute('aria-label');
        grid.className = 'cat-stack';
        var html = '';
        cats.forEach(function (c) {
          if (state.cat !== 'all' && c.id !== state.cat) return;
          var inCat = list.filter(function (p) { return p.cat === c.id; });
          if (inCat.length) html += sectionFor(c, inCat);
        });
        grid.innerHTML = html;
        if (window.hanekomInitShelves) window.hanekomInitShelves(grid);
      }

      var empty = document.getElementById('empty');
      if (empty) empty.hidden = list.length > 0;
      var emptyQuery = document.getElementById('empty-query');
      if (emptyQuery) emptyQuery.textContent = state.q ? '\u201c' + state.q + '\u201d' : 'that item';
      var emptyWa = document.getElementById('empty-wa');
      if (emptyWa) {
        var msg = 'Hello Hanekom, I searched your PPE catalogue for "' + (state.q || 'an item') + '" but could not find a suitable match. Please help me choose or source the right product.';
        emptyWa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
      }
      grid.hidden = list.length === 0;
    }

    // The build pre-renders the full grid into the HTML so crawlers and
    // no-JS visitors see every product. Leave it alone until the visitor
    // actually filters or searches.
    if (grid.dataset.prerendered === 'true' && !location.hash && !state.q) {
      grid.dataset.prerendered = 'used';
      return;
    }

    // deep link: products.html#cat=foot
    // products.html#cat=foot — the value goes into a CSS selector, so it is
    // matched against the known category ids rather than interpolated. An
    // unmatched or hostile value renders the full grid instead of throwing a
    // selector SyntaxError that would leave the page blank.
    var hash = location.hash.replace('#', '');
    var btn = null;
    if (hash.indexOf('cat=') === 0) {
      var want = decode(hash.slice(4));
      var known = cats.filter(function (c) { return c.id === want; })[0];
      if (known && fbox) btn = fbox.querySelector('[data-cat="' + known.id + '"]');
    }
    if (btn) btn.click(); else render();

    // A search launched elsewhere on the site should land on the actual
    // matching cards rather than at the catalogue introduction.
    if (state.q) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var target = grid.querySelector('.product') || document.getElementById('empty');
          if (target) target.scrollIntoView({ behavior:'smooth', block:'start' });
        });
      });
    }
  }

  /* ---------------- add-to-quotation picker ----------------
     A product is not added until the visitor confirms quantity and every
     applicable catalogue option. Re-opening an existing line edits it; removal
     remains an explicit action on the quotation page, so a second click can
     never accidentally discard a configured line. */
  function initQuotePicker() {
    if (document.getElementById('quote-picker')) return;

    var dialog = document.createElement('dialog');
    dialog.id = 'quote-picker';
    dialog.className = 'quote-picker';
    dialog.setAttribute('aria-labelledby', 'quote-picker-title');
    dialog.innerHTML =
      '<form method="dialog" id="quote-picker-form">' +
        '<button type="button" class="qp-close" data-qp-close aria-label="Close">&times;</button>' +
        '<div class="qp-head">' +
          '<span class="qp-img"><img id="quote-picker-img" src="" alt="" width="92" height="92"></span>' +
          '<span>' +
          '<h2 id="quote-picker-title">Configure product</h2>' +
          '<p id="quote-picker-variant"></p></span>' +
        '</div>' +
        '<div class="qp-fields" id="quote-picker-fields"></div>' +
        '<p class="qp-note">Sizes and colours are requested and will be confirmed on the written quotation.</p>' +
        '<div class="qp-actions">' +
          '<button type="button" class="btn btn-ghost" data-qp-close>Cancel</button>' +
          '<button type="submit" class="btn btn-primary" id="quote-picker-save">Add to quotation</button>' +
        '</div>' +
        '<a class="qp-view" href="quote.html">View quotation list <span aria-hidden="true">&rarr;</span></a>' +
      '</form>';
    document.body.appendChild(dialog);

    var form = document.getElementById('quote-picker-form');
    var fields = document.getElementById('quote-picker-fields');
    var current = null;

    function optionField(p, o, selected) {
      var id = 'qp-' + o.key;
      return '<div class="field"><label for="' + id + '">' + esc(o.label) + ' <span class="req">*</span></label>' +
        '<select id="' + id + '" data-qp-option="' + esc(o.key) + '" required>' +
          '<option value="">Choose ' + esc(o.label.toLowerCase()) + '&hellip;</option>' +
          o.values.map(function (v) {
            return '<option value="' + esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + esc(v) + '</option>';
          }).join('') +
        '</select></div>';
    }

    function openPicker(code) {
      var p = byCode(code); if (!p) return;
      current = p;
      var line = api.line(code) || { q: 1, s: '', c: '' };
      document.getElementById('quote-picker-title').textContent = p.name;
      document.getElementById('quote-picker-variant').textContent = p.variant || p.tag || '';
      var img = document.getElementById('quote-picker-img');
      img.src = 'assets/cat/' + p.img + '-400.webp';
      img.alt = p.name;
      fields.innerHTML =
        '<div class="field"><label for="qp-quantity">Quantity <span class="req">*</span></label>' +
        '<input id="qp-quantity" type="number" inputmode="numeric" min="1" max="100000" step="1" required value="' + line.q + '"></div>' +
        (p.opts || []).map(function (o) {
          return optionField(p, o, o.key === 'size' ? line.s : line.c);
        }).join('');
      document.getElementById('quote-picker-save').textContent = api.line(code) ? 'Update selection' : 'Add to quotation';
      dialog.showModal();
      setTimeout(function () { document.getElementById('qp-quantity').focus(); }, 0);
    }

    function paintButtons(code) {
      document.querySelectorAll('[data-add]').forEach(function (b) {
        if (code && b.dataset.add !== code) return;
        var added = !!api.line(b.dataset.add);
        b.classList.toggle('added', added);
        b.textContent = added ? 'Edit selection' : 'Add to quote';
      });
    }

    document.addEventListener('click', function (e) {
      var add = e.target.closest('[data-add]');
      if (add) { e.preventDefault(); openPicker(add.dataset.add); return; }
      if (e.target.closest('[data-qp-close]')) dialog.close();
    });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!current || !form.checkValidity()) { form.reportValidity(); return; }
      var value = { q: document.getElementById('qp-quantity').value, s: '', c: '' };
      fields.querySelectorAll('[data-qp-option]').forEach(function (select) {
        if (select.dataset.qpOption === 'size') value.s = select.value;
        if (select.dataset.qpOption === 'colour') value.c = select.value;
      });
      api.add(current.code, value);
      paintButtons(current.code);
      dialog.close();
    });
    document.addEventListener('quote:change', function () { paintButtons(); });
    paintButtons();
  }





  /* ---------------- floating contact button ----------------
     The markup is a <details>, so opening, closing and keyboard operation all
     work with this script absent. Everything here is enhancement on top:
     closing on Escape, closing when you click away, and letting the options
     animate out before the element actually collapses (a <details> snaps shut
     instantly, which looks broken next to the way they flew in). */
  function initFloatingContact() {
    var box = document.getElementById('wa-float');
    if (!box) return;
    var fab = box.querySelector('summary');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var closing = null;

    function close(refocus) {
      if (!box.open || closing) return;
      if (reduced) { box.open = false; if (refocus && fab) fab.focus(); return; }
      box.classList.add('wa-closing');
      closing = setTimeout(function () {
        box.classList.remove('wa-closing');
        box.open = false;
        closing = null;
        if (refocus && fab) fab.focus();
      }, 170);
    }

    // Escape closes and puts focus back where the visitor left it.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.open) { e.stopPropagation(); close(true); }
    });

    // Clicking anywhere else closes it. Pointerdown rather than click so it
    // does not fight the link the visitor is actually trying to press.
    document.addEventListener('pointerdown', function (e) {
      if (box.open && !box.contains(e.target)) close(false);
    });

    // Following one of the options should not leave the panel hanging open
    // behind the WhatsApp or mail handover.
    box.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.wa-opt');
      if (!a) return;
      track(a.classList.contains('wa-mail') ? 'Email opened' : 'WhatsApp opened',
            { from: 'floating button' });
      setTimeout(function () { box.open = false; }, 60);
    });

    // Replay the heartbeat when the visitor ADDS something to their quote --
    // the one moment where drawing the eye to "talk to us" is useful rather
    // than decorative. Only on an increase, so typing a quantity (which also
    // fires quote:change) does not set it beating on every keystroke.
    var lastCount = api.count();
    document.addEventListener('quote:change', function () {
      var n = api.count();
      var grew = n > lastCount;
      lastCount = n;
      if (!grew || box.open || reduced) return;
      box.classList.remove('wa-again');
      void box.offsetWidth;                 // force the animation to restart
      box.classList.add('wa-again');
      setTimeout(function () { box.classList.remove('wa-again'); }, 8200);
    });

    // A stray click on the summary while closing would re-open it mid-fade.
    box.addEventListener('toggle', function () {
      if (!box.open && closing) { clearTimeout(closing); closing = null; box.classList.remove('wa-closing'); }
    });
  }

  /* ---------------- conversion events ----------------
     Four moments worth counting. Each is a no-op until an analytics provider is
     configured in site.config.json — nothing is loaded, nothing is sent, and no
     consent banner is needed on a site that has not opted in. */
  function track(name, props) {
    if (!(CFG.analytics && CFG.analytics.on)) return;
    try {
      if (window.plausible) window.plausible(name, props ? { props: props } : undefined);
    } catch (e) { /* analytics must never break the page */ }
  }
  window.hanekomTrack = track;

  /* ---------------- shareable quote state ----------------
     localStorage is the primary store: it survives refresh and multi-page
     navigation, and needs no backend. But it is per-browser — it does not
     follow a buyer from their phone to their desk, and private mode can drop
     it. So the list is also expressible as a URL, which is portable, works
     with no storage at all, and lets a buyer send a draft to a colleague.
     Product ids are used rather than codes because codes contain spaces and
     brackets ("PN 10(S)+PN 361"). */
  function byId(id) {
    var list = window.HANEKOM_PRODUCTS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  // Fields are joined with "," and lines with "|", both of which
  // encodeURIComponent escapes — so no value can ever forge a separator.
  function encodeQuote() {
    var b = read(), out = [];
    Object.keys(b).forEach(function (code) {
      var p = byCode(code); if (!p) return;
      var v = b[code];
      out.push([p.id, v.q, v.s, v.c].map(encodeURIComponent).join(','));
    });
    return out.join('|');
  }
  window.hanekomQuoteLink = function () {
    var q = encodeQuote();
    return absolute('quote.html') + (q ? '#q=' + q : '');
  };

  // A shared link is untrusted input: it may have been sent to the visitor by
  // anyone. Bound it before it is parsed, cap the number of lines, drop ids
  // that are not in the catalogue, and put every field through cleanLine —
  // which only accepts sizes and colours this product actually offers.
  var MAX_HASH = 4000;

  function decode(s) {
    try { return decodeURIComponent(s || ''); } catch (e) { return ''; }
  }

  function importQuoteFromUrl() {
    var m = /[#&]q=([^&]*)/.exec(location.hash);
    if (!m || m[1].length > MAX_HASH) return false;
    var added = 0, b = read();
    m[1].split('|').slice(0, MAX_LINES).forEach(function (pair) {
      if (!pair) return;
      var bits = pair.indexOf(',') > -1 ? pair.split(',') : pair.split(':');
      var p = byId(decode(bits[0]));
      if (!p) return;                       // unknown id: skip, never invent
      b[p.code] = cleanLine(p, { q: decode(bits[1]), s: decode(bits[2]), c: decode(bits[3]) });
      added++;
    });
    if (!added) return false;
    write(b);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    return true;
  }
  window.hanekomImportQuote = importQuoteFromUrl;

  /* ---------------- forms ----------------
     Two failure modes matter here, and neither may look like success:
       1. the site was built without a form access key  -> offline mode
       2. the form service rejects or is unreachable    -> visible error + retry
     Nothing is ever swallowed. If we cannot send it, we say so and hand the
     visitor a route that does work. */

  // Turn whatever the visitor filled in into a readable message. Used for the
  // mailto and WhatsApp routes, so nothing they typed is lost when the site has
  // no form service configured.

  // The gear from the logo, as a working indicator. Marked aria-hidden because
  // the surrounding status text is what a screen reader should announce.
  function gearMarkup(cls) {
    return '<span class="hn-gear ' + (cls || '') + '" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24">' +
        '<use class="g-a" href="#i-gear"></use>' +
        '<use class="g-b" href="#i-gear"></use>' +
      '</svg></span>';
  }
  window.hanekomGear = gearMarkup;

  function formSubject(f) {
    var co = f.querySelector('[name="Company"]');
    return 'Quote request from ' + ((co && co.value.trim()) || 'the Hanekom website');
  }

  function formBody(f) {
    var out = [], skip = { botcheck: 1, access_key: 1, subject: 1, from_name: 1, redirect: 1, Page: 1 };
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name || skip[el.name] || el.type === 'submit' || el.type === 'button') return;
      var v = (el.value || '').trim();
      if (!v) return;
      out.push(el.name + ': ' + v);
    });
    return out.join('\n');
  }

  function initForms() {
    var forms = document.querySelectorAll('form[data-hanekom-form]');
    if (!forms.length) return;
    var ready = !!(CFG.form && CFG.form.ready);
    var endpoint = (CFG.form && CFG.form.endpoint) || '';
    var mail = (CFG.email && CFG.email.primary) || 'sales@hanekom.co.zm';

    /* ---- abuse controls ----
       Be clear about what these are. A static site has no server of its own,
       so there is no real rate limit here and this code cannot stop a
       determined attacker — anyone can POST to the form endpoint directly and
       never load this page at all. What it does stop is the ordinary case:
       the commodity spam bot that fills every field it finds and submits at
       once, and the visitor who double-taps Send on a slow connection.
       The durable protection is on the receiving side, and it is written up
       in SECURITY.md: Web3Forms' own spam filtering and monthly cap, plus
       ordinary mailbox filtering. Nothing here is presented as more than it
       is, and nothing here is allowed to block a real person: every check
       below either lets the submission through or explains itself on screen. */
    var MIN_FILL_MS = 3000;      // no human completes this form in 3 seconds
    var COOLDOWN_MS = 20000;     // one submission per 20s per browser

    function abuseCheck(f, started, say) {
      // 1. honeypot — a field positioned off-screen and hidden from screen
      //    readers. A person cannot see it; a bot fills it in.
      //
      //    Read .checked ONLY. An unchecked checkbox still reports
      //    value === "on" in every browser, so testing .value here treated
      //    every genuine visitor as a bot: the form showed "Thank you" and
      //    sent nothing. That is the worst possible failure — a form that
      //    lies about having worked — and it is why this is tested.
      var hp = f.querySelector('[name="botcheck"]');
      if (hp && (hp.type === 'checkbox' ? hp.checked : !!hp.value)) return 'silent';

      // 2. time trap
      if (Date.now() - started < MIN_FILL_MS) {
        say('warn', 'That was submitted very quickly. Please check the form and press Send again.');
        return 'blocked';
      }

      // 3. cooldown, so a stuck retry loop cannot hammer the endpoint
      var last = 0;
      try { last = parseInt(window.sessionStorage.getItem('hanekom_sent') || '0', 10) || 0; } catch (e) {}
      if (Date.now() - last < COOLDOWN_MS) {
        say('warn', 'We already have that request &mdash; give us a moment. ' +
                    'If something looks wrong, WhatsApp us instead and we will sort it out.');
        return 'blocked';
      }
      try { window.sessionStorage.setItem('hanekom_sent', String(Date.now())); } catch (e) {}
      return 'ok';
    }

    forms.forEach(function (f) {
      var box = f.querySelector('[data-form-status]');
      var started = Date.now();

      function say(kind, html) {
        if (!box) return;
        box.className = 'form-status ' + kind;
        box.innerHTML = html;
        box.hidden = false;
      }

      // 1. built without a form service — the form still has to WORK.
      //    Rather than disable it, we compose the visitor's own message for
      //    them: everything they typed, formatted, handed to their mail client
      //    or to WhatsApp. No third-party service, no signup, nothing lost.
      if (!ready) {
        var sub = f.querySelector('button[type=submit]');
        if (sub) sub.textContent = 'Send by email';
        say('', 'Your details go straight to <strong>' + mail + '</strong> from your own ' +
                'email app, or to WhatsApp — whichever you prefer.');

        f.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!f.checkValidity()) {
            var bad = f.querySelector(':invalid');
            if (bad) bad.focus();
            say('warn', 'Please complete the required fields marked with an asterisk.');
            return;
          }
          var url = 'mailto:' + mail +
                    '?subject=' + encodeURIComponent(formSubject(f)) +
                    '&body=' + encodeURIComponent(formBody(f));
          // mailto has a practical length limit in some clients; if the body is
          // very long, say so rather than letting it silently truncate
          if (url.length > 1900) {
            say('warn', '<strong>That is a long message.</strong> Your email app may cut it ' +
                        'short. WhatsApp handles it better — or shorten the requirement ' +
                        'details field.<span class="fs-actions">' +
                        '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' +
                        waLink(formBody(f)) + '">Send on WhatsApp instead</a></span>');
            return;
          }
          window.location.href = url;
          say('busy', gearMarkup('duo') + ' Opening your email app with everything filled in&hellip; ' +
                      'If nothing happened, use the WhatsApp button below.' +
                      '<span class="fs-actions">' +
                      '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' +
                      waLink(formBody(f)) + '">Send on WhatsApp instead</a>' +
                      '<a class="btn btn-ghost btn-sm" href="mailto:' + mail + '">Just open a blank email</a>' +
                      '</span>');
        });

        // a WhatsApp button that carries the form contents, kept up to date
        var waBtn = f.querySelector('[data-wa-form]');
        if (waBtn) {
          var refresh = function () { waBtn.href = waLink(formBody(f)); };
          f.addEventListener('input', refresh);
          f.addEventListener('change', refresh);
          refresh();
        }
        return;
      }

      // 2. connected — submit over fetch so failures are visible
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!f.checkValidity()) {
          var bad = f.querySelector(':invalid');
          if (bad) bad.focus();
          say('warn', 'Please complete the required fields marked with an asterisk.');
          return;
        }
        var verdict = abuseCheck(f, started, say);
        if (verdict !== 'ok') {
          // A honeypot hit gets no explanation — telling a bot why it failed
          // just tells the next one how to pass.
          if (verdict === 'silent') say('', 'Thank you — we have your request.');
          return;
        }
        var btn = f.querySelector('button[type=submit]');
        var label = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
        say('busy', gearMarkup('duo') + ' Sending your request&hellip;');

        fetch(endpoint, {
          method: 'POST',
          headers: { 'Accept': 'application/json' },
          body: new FormData(f)
        })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok || res.d.success === false) {
            throw new Error((res.d && res.d.message) || ('HTTP ' + res.status));
          }
          track('Quote submitted');
          window.location.href = 'thank-you.html';
        })
        .catch(function (err) {
          if (btn) { btn.disabled = false; btn.textContent = label; }
          say('error',
            '<strong>That did not send.</strong> ' +
            (err && err.message ? '<span class="fs-detail">' + esc(String(err.message)) + '</span> ' : '') +
            'Your details are still in the form — press the button to try again, ' +
            'or send the same information by WhatsApp or email.' +
            '<span class="fs-actions">' +
            '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' +
              waLink('Hello Hanekom, I would like a quotation.') + '">WhatsApp us</a>' +
            '<a class="btn btn-ghost btn-sm" href="mailto:' + mail + '">Email ' + mail + '</a>' +
            '</span>');
        });
      });
    });
  }

  /* Current-page slug for nav matching. Handles .html URLs (GitHub
     Pages) and clean extensionless URLs (Cloudflare Pages): /products,
     /products.html and /products/ all normalise to products. */
  function navSlug(v) {
    var s = String(v == null ? '' : v);
    var cut = s.indexOf("?"); if (cut > -1) s = s.slice(0, cut);
    cut = s.indexOf("#"); if (cut > -1) s = s.slice(0, cut);
    var parts = s.split("/").filter(Boolean);
    var last = parts.pop() || '';
    last = last.replace(/\.html?$/i, "");
    return last || 'index';
  }
  /* ---------------- bottom navigation ---------------- */
  var NAV_TABS = [
    { href:'index.html',     label:'Home',     icon:'#i-home' },
    { href:'products.html',  label:'Products', icon:'#i-products' },
    { href:'quote.html',     label:'Quote',    icon:'#i-quote', badge:true },
    { href:'resources.html', label:'Guides',   icon:'#i-guides' },
    { href:'contact.html',   label:'Contact',  icon:'#i-contact' },
    { label:'Search', search:true }
  ];
  // pages that belong under a tab even though they are not the tab itself
  var NAV_ALIAS = new Map();
  NAV_ALIAS.set('guide-safety-footwear', 'resources');
  NAV_ALIAS.set('guide-glove-selection', 'resources');
  NAV_ALIAS.set('guide-working-at-height', 'resources');
  NAV_ALIAS.set('guide-ppe-law-zambia', 'resources');
  NAV_ALIAS.set('industries', 'index');
  NAV_ALIAS.set('gallery', 'products');
  NAV_ALIAS.set('about', 'contact');
  NAV_ALIAS.set('thank-you', 'quote');

  function initBottomNav() {
    var nav = document.getElementById('hn-nav');
    if (!nav) return;

    NAV_TABS.forEach(function (t) { t.slug = navSlug(t.href); });
    var forced = window.__previewPage || window.__navTab || '';
    var here = forced ? navSlug(forced) : navSlug(location.pathname);
    var aliasTab = NAV_ALIAS.get(here);
    if (aliasTab) here = aliasTab;
    var active = 0;
    NAV_TABS.forEach(function (t, i) { if (t.href && t.slug === here) active = i; });

    function badgeHTML(onPuck) {
      var n = api.count();
      if (!n) return '';
      return '<span class="hn-badge"' + (onPuck ? '' : '') + '>' + n + '</span>';
    }

    function paint() {
      nav.querySelector('.hn-items').innerHTML = NAV_TABS.map(function (t, i) {
        var on = i === active;
        if (t.search) {
          return '<button type="button" class="hn-item hn-search-item" data-i="' + i + '" data-search-nav aria-label="Open site search"' + (on ? ' aria-current="true"' : '') + '>' +
                 '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.7" cy="10.7" r="6.6"></circle><path d="m15.8 15.8 5 5"></path></svg>' +
                 '<span class="lbl">Search</span></button>';
        }
        return '<a class="hn-item" href="' + t.href + '"' + (on ? ' aria-current="page"' : '') +
               ' data-i="' + i + '">' +
                 '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use href="' + t.icon + '"></use></svg>' +
                 (t.badge && !on ? badgeHTML(false) : '') +
                 '<span class="lbl">' + t.label + '</span>' +
               '</a>';
      }).join('');

      var t = NAV_TABS[active];
      nav.style.setProperty('--notch-x', ((active + 0.5) / NAV_TABS.length * 100).toFixed(2) + '%');
      nav.querySelector('.hn-puck').innerHTML =
        '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use href="' + t.icon + '"></use></svg>' +
        (t.badge ? badgeHTML(true) : '');
    }

    // left/right arrows move between tabs, as a tablist should
    nav.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var cur = document.activeElement && document.activeElement.closest('.hn-item');
      if (!cur) return;
      e.preventDefault();
      var i = (+cur.dataset.i + (e.key === 'ArrowRight' ? 1 : -1) + NAV_TABS.length) % NAV_TABS.length;
      var next = nav.querySelector('[data-i="' + i + '"]');
      if (next) next.focus();
    });

    // Page links navigate immediately; only the search tab needs interception.
    nav.addEventListener('click', function (e) {
      var item = e.target.closest('.hn-item');
      if (!item || !item.hasAttribute('data-search-nav')) return;
      e.preventDefault();
      var trigger = document.querySelector('.nav-search-trigger');
      if (trigger) trigger.click();
    });

    document.addEventListener('quote:change', paint);
    paint();
  }

  /* ---------------- arrival motion ---------------- */
  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var targets = document.querySelectorAll(
      'section > .wrap > .grid > *, .product-grid > *, .steps > .step, .split > *, .gallery figure'
    );
    if (!targets.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        // the stagger delay exists only for the arrival animation; clear it
        // once it has served its purpose (delay + .55s transition < 900ms)
        // so later transitions — e.g. the card hover lift — respond instantly
        setTimeout(function () { el.style.transitionDelay = ''; }, 900);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .04 });

    targets.forEach(function (el, i) {
      // anything already on screen at load stays visible — no blank first frame
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) { el.classList.add('reveal', 'in'); return; }
      el.classList.add('reveal');
      el.style.transitionDelay = (Math.min(i % 8, 5) * 45) + 'ms';
      io.observe(el);
    });
  }

  /* ---------------- branded loading screen ---------------- */
  function initSiteLoader() {
    var loader = document.getElementById('site-loader');
    if (!loader) return;
    var hidden = false;
    var shownAt = performance.now();
    var motionBeat = 420;

    function hideLoader() {
      if (hidden) return;
      hidden = true;
      loader.classList.add('is-hidden');
    }
    function showForNavigation(e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey ||
          e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin || url.protocol.indexOf('http') !== 0 ||
          (url.pathname === location.pathname && url.search === location.search && url.hash)) return;
      // Let the navigation button begin its hop before the overlay covers it.
      // Other links get only a tiny acknowledgement delay.
      var delay = a.closest('.hn-nav') ? motionBeat / 2 : motionBeat / 4;
      setTimeout(function () {
        hidden = false;
        loader.classList.remove('is-hidden');
      }, delay);
    }

    window.addEventListener('load', function () {
      var remaining = Math.max(0, motionBeat - (performance.now() - shownAt));
      setTimeout(function () {
        requestAnimationFrame(function () { requestAnimationFrame(hideLoader); });
      }, remaining);
    }, { once: true });
    window.addEventListener('pageshow', function (e) { if (e.persisted) hideLoader(); });
    document.addEventListener('click', showForNavigation, true);
    setTimeout(hideLoader, 2500); // never trap a visitor if an asset stalls
  }

  /* ---------------- intentional page transitions ---------------- */
  function initPageTransitions() {
    // Cross-document View Transitions handle modern browsers. This small
    // fallback gives other browsers the same purposeful exit without delaying
    // modified clicks, downloads, external links, hashes or the hopping nav.
    if ('startViewTransition' in document) return;
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!a || a.closest('.hn-nav') || e.defaultPrevented || e.button !== 0 ||
          e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' ||
          a.hasAttribute('download')) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin || url.protocol.indexOf('http') !== 0 ||
          (url.pathname === location.pathname && url.search === location.search && url.hash)) return;
      e.preventDefault();
      document.documentElement.classList.add('page-is-leaving');
      setTimeout(function () { location.href = url.href; }, 210);
    });
  }

  /* ---------------- theme (light / dark) ---------------- */
  var THEME_KEY = 'hn-theme';
  var THEME_META = { dark: '#121A16', light: '#F4F6EF' };
  /* No stored preference: phones open on the daylight catalogue look (clean
     white cards, like a modern storefront); desktop keeps the dark glass
     identity. A stored preference always wins on every viewport. */
  function defaultTheme() {
    try {
      return matchMedia('(max-width:700px)').matches ? 'light' : 'dark';
    } catch (e) { return 'dark'; }
  }
  function getTheme() {
    var stored = '';
    try { stored = localStorage.getItem(THEME_KEY) || ''; } catch (e) { stored = ''; }
    if (stored === 'light' || stored === 'dark') return stored;
    return defaultTheme();
  }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_META[t] || THEME_META.dark);
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      var label = t === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
      b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      b.setAttribute('aria-label', label);
      b.title = label;
    });
  }
  var THEME_TOGGLE_HTML =
    '<button type="button" class="theme-toggle" aria-pressed="false" aria-label="Switch theme">' +
    '<svg class="tt-ico tt-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.4"></circle><path d="M12 2.6v2.3M12 19.1v2.3M2.6 12h2.3M19.1 12h2.3M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19"></path></svg>' +
    '<svg class="tt-ico tt-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 14.2A8.6 8.6 0 0 1 9.8 3.4a8.6 8.6 0 1 0 10.8 10.8z"></path></svg>' +
    '</button>';
  function initTheme() {
    if (!document.querySelector('.theme-toggle')) {
      var host = document.querySelector('.wa-float');
      if (host && host.parentNode) host.insertAdjacentHTML('beforebegin', THEME_TOGGLE_HTML);
      else if (document.body) document.body.insertAdjacentHTML('beforeend', THEME_TOGGLE_HTML);
    }
    applyTheme(getTheme());
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.theme-toggle');
      if (!b) return;
      e.preventDefault();
      var next = getTheme() === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, next); } catch (err) {}
      var reduce = false;
      try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
      if (document.startViewTransition && !reduce) document.startViewTransition(function () { applyTheme(next); });
      else applyTheme(next);
    });
  }

  /* ---------------- boot ---------------- */
  // exposed so a single-page preview can re-run it after swapping <main>
  window.hanekomBoot = function () {
    applyPublicCataloguePolicy();
    initTheme();
    initNav();
    initGlobalSearch();
    paintCount();
    initCatalogue();
    initQuotePicker();
    initBottomNav();
    initForms();
    initFloatingContact();
    initReveal();
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  };
  document.addEventListener('DOMContentLoaded', window.hanekomBoot);
})();

/* The selected bubble stays in its liquid cradle. Hover lightly accents
   a normal icon without replacing or recolouring the selected bubble. */
(function () {
  function initLiquidWave() {
    var nav = document.getElementById('hn-nav');
    if (!nav) return;
    var bar = nav.querySelector('.hn-bar');
    var puck = nav.querySelector('.hn-puck');
    if (!bar || !puck) return;
    var canClip = window.CSS && CSS.supports('clip-path', 'path("M0 0 L1 0 L1 1 Z")');
    var tabs = nav.querySelectorAll('.hn-item');
    var current = nav.querySelector('.hn-item[aria-current]');
    var selected = current ? Number(current.getAttribute('data-i')) : 0;
    var index = selected;
    var preview = -1;
    var frame = 0;
    var x = 0;
    // Solid glyphs echo the reference, with a restrained hard edge for depth.
    var iconArt = [
  {silhouette: "<path fill-rule=\"evenodd\" d=\"M12 2.8 2.9 10.6a1.5 1.5 0 0 0 1.9 2.3l.7-.6v6.6a2.2 2.2 0 0 0 2.2 2.2h10.4a2.2 2.2 0 0 0 2.2-2.2v-6.6l.7.6a1.5 1.5 0 0 0 1.9-2.3L12 2.8ZM10 21v-6.5h4V21h-4Z\"/>", detail: "", shine: "<path d=\"m5.5 10.2 6.5-5.5\"/>"},
  {silhouette: "<path d=\"m12 2.7 9 4.8v9.6l-9 4.6-9-4.6V7.5Z\"/>", detail: "<path d=\"m3.6 7.7 8.4 4.4 8.4-4.4M12 12.1v8.6\"/>", shine: "<path d=\"m5.5 7.1 6.5-3.5\"/>"},
  {silhouette: "<path d=\"M7.3 3.1h8.1l4.1 4.1v11.9a2 2 0 0 1-2 2H7.3a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2Z\"/>", detail: "<path d=\"M15.4 3.3v3.8h3.8M8.5 11h7.2M8.5 14.3h7.2M8.5 17.6h4.6\"/>", shine: "<path d=\"M6.8 8.3V6.1c0-.8.6-1.4 1.4-1.4\"/>"},
  {silhouette: "<path d=\"M11.3 6.2C8.9 4.5 6.3 4.2 3.2 5.4v12.8c3.1-1.2 5.7-.9 8.1.9V6.2ZM12.7 6.2c2.4-1.7 5-2 8.1-.8v12.8c-3.1-1.2-5.7-.9-8.1.9V6.2Z\"/>", detail: "<path d=\"M5.6 9c1.2-.3 2.3-.1 3.4.4M15 9.4c1.1-.5 2.2-.7 3.4-.4\"/>", shine: "<path d=\"M4.5 6.5c2.4-.8 4.3-.4 6 1\"/>"},
  {silhouette: "<path d=\"M20.5 11.7a8.4 8.4 0 0 1-8.5 8.5 8.5 8.5 0 0 1-4.2-1.1L3.4 20l1.5-4.4a8.4 8.4 0 1 1 15.6-3.9Z\"/>", detail: "<path d=\"M8.4 11.9h.01M12 11.9h.01M15.6 11.9h.01\" stroke-width=\"2.5\"/>", shine: "<path d=\"M6.3 8.4A6.8 6.8 0 0 1 10 5.6\"/>"},
  {silhouette: "<path fill-rule=\"evenodd\" d=\"M10.2 3.2a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 3.1a3.9 3.9 0 1 1 0 7.8 3.9 3.9 0 0 1 0-7.8Z\"/><path d=\"m14.8 14.8 5.2 5.2a1.6 1.6 0 0 0 2.2-2.2L17 12.6Z\"/>", detail: "", shine: "<path d=\"M6.5 8.5a4.5 4.5 0 0 1 2.8-2.3\"/>"}
    ];
    function modernIcon(i) {
      var art = iconArt[i];
      return '<svg class="ico ico-3d ico-solid" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<g fill="#082816" stroke="none" opacity=".34" transform="translate(.65 .9)">' + art.silhouette + '</g>' +
        '<g fill="currentColor" stroke="none">' + art.silhouette + '</g>' +
        '<g fill="none" stroke="var(--icon-cut,#F3F9EF)" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">' + art.detail + '</g>' +
        '<g fill="none" stroke="#FFF7D6" stroke-width=".95" stroke-linecap="round" opacity=".70">' + art.shine + '</g></svg>';
    }
    function modernizeIcons() {
      nav.querySelectorAll('.hn-item').forEach(function (item) {
        var icon = item.querySelector('svg');
        if (icon) icon.outerHTML = modernIcon(Number(item.getAttribute('data-i')));
      });
      var badge = puck.querySelector('.hn-badge');
      puck.innerHTML = modernIcon(selected) + (badge ? badge.outerHTML : '');
    }

    function itemAt(i) { return nav.querySelector('.hn-item[data-i="' + i + '"]'); }
    function target(i, width) {
      var item = itemAt(i);
      if (!item) return (i + .5) * width / tabs.length;
      var rect = item.getBoundingClientRect();
      return rect.left + rect.width / 2 - bar.getBoundingClientRect().left;
    }
    function theme(item) {
      if (!item) return;
      var style = getComputedStyle(item);
      nav.style.setProperty('--puck-color', style.getPropertyValue('--item-fill').trim());
      nav.style.setProperty('--puck-ring', style.getPropertyValue('--item-ring').trim());
      nav.style.setProperty('--puck-ink', style.getPropertyValue('--item-ink').trim());
    }
    function position(i) {
      var width = bar.getBoundingClientRect().width;
      if (width) nav.style.setProperty('--notch-x', (target(i, width) / width * 100).toFixed(2) + '%');
    }

    function draw(center, stretch) {
      var box = bar.getBoundingClientRect();
      var width = box.width;
      var h = box.height || 82;
      if (width < 150) return;
      // Every curve dimension scales with the bar height, so the compact
      // phone dock (64px) gets a proportionally smaller scoop than the
      // 82px desktop dock and never crowds the neighbouring tabs.
      var s = Math.min(1, h / 82);
      x = center;
      // Keep a small rounded cap beyond an end tab, as in the reference.
      // Narrow screens use a flowing side shoulder when there is no room.
      var edgeDistance = Math.min(center, width - center);
      var edgeBlend = Math.max(0, Math.min(1, (190 * s - edgeDistance) / (100 * s)));
      // Let the cradle sweep under the neighbouring tabs, while an end tab
      // keeps its short outer shoulder and the rounded bar cap.
      var innerReach = (120 + stretch * 12) * s;
      var outerReach = innerReach - 35 * s * edgeBlend;
      var leftReach = center <= width / 2 ? outerReach : innerReach;
      var rightReach = center >= width / 2 ? outerReach : innerReach;
      var cap = (edgeDistance > 100 * s ? 25 : 18) * s;
      var start = Math.max(cap, center - leftReach);
      var end = Math.min(width - cap, center + rightReach);
      var left = center - start;
      var right = end - center;
      var depth = (52 + stretch * 5) * s;
      var corner = 25 * s;   // bar corner radius
      var shoulder = 19 * s; // where the top shoulder begins
      var nub = 7 * s;       // flat run before the shoulder curve
      var nearLeft = start < corner;
      var nearRight = end > width - corner;
      var leftWing = nearLeft
        ? 'M0 ' + corner.toFixed(1) + ' Q0 ' + shoulder.toFixed(1) + ' ' + nub.toFixed(1) + ' ' + shoulder.toFixed(1) + ' C' +
          (nub + Math.min(14 * s, (center - nub) * .42)).toFixed(1) + ' ' + shoulder.toFixed(1) + ' ' +
          (center - Math.min(30 * s, left * .55)).toFixed(1) + ' ' + depth.toFixed(1) + ' ' +
          center.toFixed(1) + ' ' + depth.toFixed(1) + ' '
        : 'M' + corner.toFixed(1) + ' 0 L' + start.toFixed(1) + ' 0 C' +
          (start + left * .65).toFixed(1) + ' 0 ' +
          (center - Math.min(42 * s, left * .4)).toFixed(1) + ' ' + depth.toFixed(1) + ' ' +
          center.toFixed(1) + ' ' + depth.toFixed(1) + ' ';
      var rightWing = nearRight
        ? 'C' + (center + Math.min(30 * s, right * .55)).toFixed(1) + ' ' + depth.toFixed(1) + ' ' +
          (width - nub - Math.min(14 * s, (width - center - nub) * .42)).toFixed(1) + ' ' + shoulder.toFixed(1) + ' ' +
          (width - nub).toFixed(1) + ' ' + shoulder.toFixed(1) + ' Q' + width.toFixed(1) + ' ' + shoulder.toFixed(1) + ' ' + width.toFixed(1) + ' ' + corner.toFixed(1) + ' '
        : 'C' + (center + Math.min(42 * s, right * .4)).toFixed(1) + ' ' + depth.toFixed(1) + ' ' +
          (end - right * .65).toFixed(1) + ' 0 ' + end.toFixed(1) + ' 0 L' +
          (width - corner).toFixed(1) + ' 0 Q' + width.toFixed(1) + ' 0 ' +
          width.toFixed(1) + ' ' + corner.toFixed(1) + ' ';
      var flat = (h - corner).toFixed(1);
      var d = leftWing + rightWing +
        'L' + width.toFixed(1) + ' ' + flat + ' Q' + width.toFixed(1) + ' ' + h.toFixed(1) + ' ' +
        (width - corner).toFixed(1) + ' ' + h.toFixed(1) + ' L' + corner.toFixed(1) + ' ' + h.toFixed(1) +
        ' Q0 ' + h.toFixed(1) + ' 0 ' + flat + ' L0 ' + corner.toFixed(1) + ' ' +
        (nearLeft ? 'Z' : 'Q0 0 ' + corner.toFixed(1) + ' 0 Z');
      bar.style.clipPath = 'path("' + d + '")';
      bar.classList.add('is-fluid');
    }

    function move(next) {
      if (!canClip) { index = next; return; }
      cancelAnimationFrame(frame);
      var from = x;
      var to = target(next, bar.getBoundingClientRect().width);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        draw(to, 0);
        index = next;
        return;
      }
      var began = performance.now();
      bar.style.willChange = 'clip-path';
      function tick(now) {
        var t = Math.min(1, (now - began) / 360);
        var eased = t * t * (3 - 2 * t);
        draw(from + (to - from) * eased, Math.sin(Math.PI * t));
        if (t < 1) frame = requestAnimationFrame(tick);
        else { index = next; bar.style.willChange = ''; }
      }
      frame = requestAnimationFrame(tick);
    }

    function show(item) {
      var next = Number(item.getAttribute('data-i'));
      if (next === selected) { restore(); return; }
      if (next === preview) return;
      var previous = nav.querySelector('.hn-item.is-preview');
      if (previous) previous.classList.remove('is-preview');
      preview = next;
      item.classList.add('is-preview');
    }
    function restore() {
      if (preview < 0) return;
      var previous = nav.querySelector('.hn-item.is-preview');
      if (previous) previous.classList.remove('is-preview');
      preview = -1;
    }

    modernizeIcons();
    theme(itemAt(selected));
    requestAnimationFrame(function () { position(selected); });
    if (canClip) requestAnimationFrame(function () {
      draw(target(index, bar.getBoundingClientRect().width), 0);
    });
    nav.addEventListener('pointerover', function (event) {
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      var item = event.target.closest('.hn-item');
      if (item && nav.contains(item)) show(item);
    });
    nav.addEventListener('pointerout', function (event) {
      var item = event.target.closest('.hn-item');
      var next = event.relatedTarget && event.relatedTarget.closest('.hn-item');
      if (item && !next) restore();
    });
    nav.addEventListener('pointerleave', restore);
    nav.addEventListener('focusin', function (event) {
      var item = event.target.closest('.hn-item');
      if (item && nav.contains(item)) show(item);
    });
    nav.addEventListener('focusout', function (event) {
      if (!nav.contains(event.relatedTarget)) restore();
    });
    nav.addEventListener('click', function (event) {
      var item = event.target.closest('.hn-item');
      if (!item) return;
      var next = Number(item.getAttribute('data-i'));
      selected = next;
      nav.querySelectorAll('.hn-item[aria-current]').forEach(function (el) { el.removeAttribute('aria-current'); });
      item.setAttribute('aria-current', item.hasAttribute('data-search-nav') ? 'true' : 'page');
      var previous = nav.querySelector('.hn-item.is-preview');
      if (previous) previous.classList.remove('is-preview');
      preview = -1;
      modernizeIcons();
      theme(item);
      position(next);
      if (next !== index) move(next);
    });
    document.addEventListener('quote:change', function () {
      modernizeIcons();
      var item = itemAt(selected);
      nav.querySelectorAll('.hn-item[aria-current]').forEach(function (el) { el.removeAttribute('aria-current'); });
      if (item) item.setAttribute('aria-current', item.hasAttribute('data-search-nav') ? 'true' : 'page');
      theme(item);
      position(selected);
    });
    window.addEventListener('resize', function () {
      cancelAnimationFrame(frame);
      position(selected);
      if (canClip) draw(target(selected, bar.getBoundingClientRect().width), 0);
    });
  }
  document.addEventListener('DOMContentLoaded', initLiquidWave);
})();
