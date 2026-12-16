/* ==========================================================================
   Hanekom PDP gallery — automatic multi-view product gallery + zoom lightbox
   (evolved from the 100% POLYESTER WORKSUIT P03 gallery into a reusable
   component for every product detail page)

   Any product whose SKU has 2+ photo views registered in
   window.HANEKOM_VIEWS (products.js) automatically gets, with no
   page-specific code:
     - thumbnail buttons with active-state sync + "2 / 4 · Back view" counter
     - prev/next arrows on the main image (fine-pointer devices)
     - touch swipe between views (axis-locked, vertical scrolling preserved)
     - ArrowLeft / ArrowRight keyboard navigation
     - automatic rotation (data-rot, default 4.5 s): pauses on hover, focus,
       interaction, zoom and off-screen, resumes after inactivity, honours
       prefers-reduced-motion, and can be paused with a visible toggle
     - click-to-open zoom lightbox: wheel / +/- / double-click zoom, drag to
       pan, pinch zoom, prev/next buttons, swipe navigation at 100 %,
       Escape to close, image counter, focus management

   Products with a single photograph are left exactly as they are.
   No dependencies. Progressive enhancement only — no JS, the page works.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------- configuration source ---------------- */

  function skuFromDoc() {
    var hook = document.getElementById("pdp-gallery");
    if (hook) {
      var c = hook.getAttribute("data-code");
      if (c) return c;
    }
    var scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < scripts.length; i++) {
      try {
        var d = JSON.parse(scripts[i].textContent);
        var nodes = (d && d["@graph"]) || (Array.isArray(d) ? d : [d]);
        for (var j = 0; j < nodes.length; j++) {
          if (nodes[j] && nodes[j].sku) return String(nodes[j].sku);
        }
      } catch (e) { /* malformed json-ld on the page: skip it */ }
    }
    return null;
  }

  var SKU = skuFromDoc();
  var VIEWS = SKU && window.HANEKOM_VIEWS && window.HANEKOM_VIEWS[SKU];
  if (!VIEWS || VIEWS.length < 2) return; /* single-photo product: untouched */

  var hook = document.getElementById("pdp-gallery");
  var media = document.querySelector(".pdp-media");
  if (!media) return;

  var BASE = "assets/cat/" + SKU + "-";
  var ANGLES = VIEWS.map(function (v) { return v.key; });
  var LABELS = {};
  VIEWS.forEach(function (v) { LABELS[v.key] = v.label || v.key; });
  var h1 = document.querySelector("h1");
  var NAME = (h1 ? h1.textContent.trim() : SKU);
  var ROT_MS = Math.max(0, parseInt(hook && hook.getAttribute("data-rot") || "4500", 10) || 0);
  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function srcFor(view, size) { return BASE + view + "-" + size + ".webp"; }

  /* ---------------- element acquisition (pre-rendered or built) ---------------- */

  var stage = document.getElementById("pg-stage");
  var mainPic = document.getElementById("pg-main");
  var countEl = document.getElementById("pg-count");
  var rotBtn = null;
  var navPrev = null;
  var navNext = null;
  var thumbsWrap = document.querySelector(".pg-thumbs");
  var lbRoot = document.getElementById("pg-lb");
  var scope = hook || media.parentNode; /* where the thumbs live */

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }

  /* Build mode: a single-photo page is upgraded in place. The existing
     <picture> (already SEO-weighted with its alt text and srcset) becomes
     the first slide; everything else is added around it. */
  if (!stage) {
    var pic = media.querySelector("picture");
    if (!pic) return;
    pic.id = "pg-main";
    pic.querySelector("img").setAttribute("fetchpriority", "high");

    stage = el("button", "pg-stage");
    stage.type = "button";
    stage.id = "pg-stage";
    stage.setAttribute("aria-label", "Zoom in: " + NAME + ", " + LABELS[ANGLES[0]]);
    media.insertBefore(stage, pic);
    stage.appendChild(pic);

    stage.appendChild(el("span", "pg-zoom-hint",
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m20 20-4.4-4.4"/><path d="M10.5 7.8v5.4M7.8 10.5h5.4"/></svg>Tap to zoom'));

    countEl = el("span", "pg-count");
    countEl.id = "pg-count";
    countEl.setAttribute("aria-live", "polite");
    media.appendChild(countEl);

    if (!thumbsWrap) {
      thumbsWrap = el("div", "pg-thumbs");
      thumbsWrap.setAttribute("role", "group");
      thumbsWrap.setAttribute("aria-label", "Product photo views");
      scope.insertBefore(thumbsWrap, media.nextSibling);
      ANGLES.forEach(function (a, k) {
        var t = el("button", "pg-thumb" + (k === 0 ? " is-active" : ""));
        t.type = "button";
        t.setAttribute("data-angle", a);
        t.setAttribute("aria-label", "Show " + LABELS[a].toLowerCase());
        if (k === 0) t.setAttribute("aria-current", "true");
        t.innerHTML = '<img src="' + srcFor(a, 400) + '" alt="" width="78" height="78" loading="lazy" decoding="async"><span class="pg-thumb-label">' + LABELS[a] + "</span>";
        thumbsWrap.appendChild(t);
      });
    }
  }

  /* Both modes: the rotation toggle and the main-image arrows are injected
     (they are enhancements on top of the pre-rendered markup too). */
  var thumbs = Array.prototype.slice.call(thumbsWrap.querySelectorAll(".pg-thumb"));
  if (!thumbs.length || !mainPic) return;

  var current = 0;
  var swapTok = 0; /* cancels a pending auto-fade if a newer change arrives */

  /* interaction bookkeeping shared by every control */
  var lastInteract = 0;
  function markInteraction() { lastInteract = Date.now(); }

  function setAngle(i, updateLightbox, viaAuto) {
    current = ((i % ANGLES.length) + ANGLES.length) % ANGLES.length;
    var a = ANGLES[current];
    var srcset = srcFor(a, 400) + " 400w, " + srcFor(a, 1200) + " 1200w";
    var source = mainPic.querySelector("source");
    var img = mainPic.querySelector("img");
    if (source) source.setAttribute("srcset", srcset);
    if (img) {
      if (viaAuto) {
        /* auto rotation crosses over with a soft fade; manual changes stay
           instant so the interface always feels directly connected */
        var tok = ++swapTok;
        img.classList.add("pg-swap");
        setTimeout(function () {
          if (tok !== swapTok) return;
          img.setAttribute("src", srcFor(a, 1200));
          img.setAttribute("srcset", srcset);
          img.setAttribute("alt", NAME + " \u2014 " + LABELS[a].toLowerCase());
          img.classList.remove("pg-swap");
        }, 180);
      } else {
        swapTok++;
        img.setAttribute("src", srcFor(a, 1200));
        img.setAttribute("srcset", srcset);
        img.setAttribute("alt", NAME + " \u2014 " + LABELS[a].toLowerCase());
      }
    }
    stage.setAttribute("aria-label", "Zoom in: " + NAME + ", " + LABELS[a]);
    if (countEl) countEl.textContent = (current + 1) + " / " + ANGLES.length + " \u00b7 " + LABELS[a];
    thumbs.forEach(function (t, k) {
      t.classList.toggle("is-active", k === current);
      if (k === current) t.setAttribute("aria-current", "true");
      else t.removeAttribute("aria-current");
    });
    if (updateLightbox && lb && lb.isOpen) lb.show(a);
  }

  thumbs.forEach(function (t, k) {
    t.addEventListener("click", function () { markInteraction(); setAngle(k, true); });
  });

  /* ---------------- main-image prev / next arrows ---------------- */
  navPrev = el("button", "pg-nav pg-nav-prev");
  navPrev.type = "button";
  navPrev.setAttribute("aria-label", "Previous view");
  navPrev.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  navNext = el("button", "pg-nav pg-nav-next");
  navNext.type = "button";
  navNext.setAttribute("aria-label", "Next view");
  navNext.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  media.appendChild(navPrev);
  media.appendChild(navNext);
  navPrev.addEventListener("click", function () { markInteraction(); setAngle(current - 1, true); });
  navNext.addEventListener("click", function () { markInteraction(); setAngle(current + 1, true); });

  /* ---------------- touch swipe on the main image ----------------
     Axis-locked: a horizontal intent takes the gesture and slides the
     photo; a vertical intent releases it to the page so scrolling is never
     hijacked. A swipe also swallows the trailing click so the lightbox
     does not pop open mid-swipe. */
  var swipe = null;
  var suppressStageClick = false;
  var mainImg = mainPic.querySelector("img");

  stage.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "touch" || lb.isOpenSafe()) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, engaged: false };
  });
  stage.addEventListener("pointermove", function (e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    swipe.dx = e.clientX - swipe.x;
    var dy = e.clientY - swipe.y;
    if (!swipe.engaged) {
      if (Math.abs(swipe.dx) > 18 && Math.abs(swipe.dx) > Math.abs(dy) * 1.35) {
        swipe.engaged = true;
        stage.classList.add("is-swiping");
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      } else if (Math.abs(dy) > 18) {
        swipe = null; /* vertical: let the page scroll */
        return;
      }
    }
    if (swipe && swipe.engaged) {
      e.preventDefault();
      if (mainImg) mainImg.style.transform = "translateX(" + (swipe.dx * 0.85) + "px)";
    }
  }, { passive: false });
  function endSwipe(e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    var s = swipe; swipe = null;
    stage.classList.remove("is-swiping");
    if (mainImg) mainImg.style.transform = "";
    if (s.engaged) {
      suppressStageClick = true;
      markInteraction();
      if (s.dx < -48) setAngle(current + 1, true);
      else if (s.dx > 48) setAngle(current - 1, true);
      setTimeout(function () { suppressStageClick = false; }, 60);
    }
  }
  stage.addEventListener("pointerup", endSwipe);
  stage.addEventListener("pointercancel", endSwipe);

  /* ---------------- automatic rotation ----------------
     Opt-in via data-rot (default 4500 ms). Never starts under
     prefers-reduced-motion. Pauses on hover, keyboard focus, any manual
     interaction, open lightbox, off-screen and hidden documents; resumes
     8 s after the last interaction. The visible toggle lets a visitor
     pause or resume rotation outright. */
  var rot = { on: false, userPaused: false, hovering: false, visible: true, timer: null };

  rotBtn = el("button", "pg-rot");
  rotBtn.type = "button";
  rotBtn.id = "pg-rot";
  media.appendChild(rotBtn);

  function rotBtnPaint() {
    rotBtn.setAttribute("aria-pressed", rot.on ? "true" : "false");
    rotBtn.setAttribute("aria-label", rot.on ? "Pause automatic image rotation" : "Resume automatic image rotation");
    rotBtn.title = rot.on ? "Pause automatic image rotation" : "Resume automatic image rotation";
    rotBtn.innerHTML = rot.on
      ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4h4v16H7zM13 4h4v16h-4z"/></svg>'
      : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg>';
  }
  rotBtnPaint();
  rotBtn.addEventListener("click", function () {
    rot.on = !rot.on;
    if (rot.on) rot.userPaused = false;
    rotBtnPaint();
    markInteraction();
  });

  if (ROT_MS >= 2500 && !reducedMotion) {
    rot.on = true;
    rotBtnPaint();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { rot.visible = en.intersectionRatio >= 0.5; });
      }, { threshold: [0, 0.5, 1] }).observe(media);
    }

    media.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") rot.hovering = true; });
    media.addEventListener("pointerleave", function () { rot.hovering = false; });

    rot.timer = setInterval(function () {
      if (!rot.on || rot.userPaused) return;
      if (document.hidden || !rot.visible || rot.hovering) return;
      if (media.contains(document.activeElement)) return;
      if (lb.isOpenSafe()) return;
      if (Date.now() - lastInteract < 8000) return;
      setAngle(current + 1, false, true);
    }, ROT_MS);
  } else {
    rotBtn.hidden = true; /* nothing to pause */
  }

  /* ---------------- lightbox ---------------- */
  if (!lbRoot) {
    lbRoot = el("div", "pg-lb");
    lbRoot.id = "pg-lb";
    lbRoot.setAttribute("role", "dialog");
    lbRoot.setAttribute("aria-modal", "true");
    lbRoot.setAttribute("aria-label", "Zoomed product photos \u2014 use the arrow keys to change view and escape to close");
    lbRoot.hidden = true;
    lbRoot.innerHTML =
      '<div class="pg-lb-top">' +
        '<span class="pg-lb-title">' + NAME.replace(/&/g, "&amp;").replace(/</g, "&lt;") + " (" + SKU.replace(/&/g, "&amp;") + ')</span>' +
        '<button type="button" class="pg-lb-btn pg-lb-close" id="pg-lb-close" aria-label="Close zoom view"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      "</div>" +
      '<div class="pg-lb-stage" id="pg-lb-stage">' +
        '<img id="pg-lb-img" src="' + srcFor(ANGLES[0], 1200) + '" alt="" draggable="false">' +
      "</div>" +
      '<div class="pg-lb-bar">' +
        '<button type="button" class="pg-lb-btn" id="pg-lb-prev" aria-label="Previous view"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 5.5-7 6.5 7 6.5"/></svg></button>' +
        '<button type="button" class="pg-lb-btn" id="pg-lb-zout" aria-label="Zoom out"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg></button>' +
        '<span class="pg-lb-pct" id="pg-lb-pct">100%</span>' +
        '<button type="button" class="pg-lb-btn" id="pg-lb-zin" aria-label="Zoom in"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></button>' +
        '<button type="button" class="pg-lb-btn" id="pg-lb-next" aria-label="Next view"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 5.5 7 6.5-7 6.5"/></svg></button>' +
        '<span class="pg-lb-count" id="pg-lb-count"></span>' +
      "</div>";
    document.body.appendChild(lbRoot);
  }

  var lb = { isOpen: false, isOpenSafe: function () { return this.isOpen; } };
  var lbImg = document.getElementById("pg-lb-img");
  var lbStage = document.getElementById("pg-lb-stage");
  var lbPct = document.getElementById("pg-lb-pct");
  var lbCount = document.getElementById("pg-lb-count");
  var lbClose = document.getElementById("pg-lb-close");
  var lbPrev = document.getElementById("pg-lb-prev");
  var lbNext = document.getElementById("pg-lb-next");
  var lbZin = document.getElementById("pg-lb-zin");
  var lbZout = document.getElementById("pg-lb-zout");

  var MIN = 1, MAX = 6, scale = 1, tx = 0, ty = 0;
  var lastFocus = null;

  function apply() {
    lbImg.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
    lbPct.textContent = Math.round(scale * 100) + "%";
  }
  function resetTransform() { scale = 1; tx = 0; ty = 0; apply(); }

  lb.show = function (a) {
    lbImg.setAttribute("src", srcFor(a, 1200));
    lbImg.setAttribute("alt", NAME + " \u2014 " + LABELS[a].toLowerCase());
    lbCount.textContent = (current + 1) + " / " + ANGLES.length + " \u00b7 " + LABELS[a];
    resetTransform();
  };

  lb.open = function () {
    if (lb.isOpen) return;
    lb.isOpen = true;
    lastFocus = document.activeElement;
    lbRoot.hidden = false;
    document.documentElement.classList.add("pg-lb-lock");
    lb.show(ANGLES[current]);
    try { lbClose.focus(); } catch (e) {}
  };

  lb.close = function () {
    if (!lb.isOpen) return;
    lb.isOpen = false;
    lbRoot.hidden = true;
    document.documentElement.classList.remove("pg-lb-lock");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  };

  function pointInStage(cx, cy) {
    var r = lbStage.getBoundingClientRect();
    return { x: cx - r.left - r.width / 2, y: cy - r.top - r.height / 2 };
  }
  function zoomAt(cx, cy, factor) {
    var ns = Math.min(MAX, Math.max(MIN, scale * factor));
    if (ns === scale) return;
    var p = pointInStage(cx, cy);
    var k = ns / scale;
    tx = p.x + (tx - p.x) * k;
    ty = p.y + (ty - p.y) * k;
    if (ns === MIN) { tx = 0; ty = 0; }
    scale = ns;
    apply();
  }
  function zoomCenter(factor) {
    var r = lbStage.getBoundingClientRect();
    zoomAt(r.left + r.width / 2, r.top + r.height / 2, factor);
  }

  /* drag / pinch / swipe-to-change-view with pointer events */
  var pointers = {};
  var pinchBase = null, panning = false, lastX = 0, lastY = 0;
  var lbSwipe = null; /* touch horizontal swipe at 100 %: change view */
  var suppressLbClick = false;

  lbStage.addEventListener("pointerdown", function (e) {
    if (e.target === lbImg || scale > 1) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = Object.keys(pointers).length;
      if (n === 2) {
        var pts = pinchPoints();
        if (pts) pinchBase = { d: pts.d, scale: scale };
      } else if (n === 1) {
        panning = true; lastX = e.clientX; lastY = e.clientY;
        lbStage.classList.add("is-panning");
      }
      try { lbStage.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    } else if (e.pointerType === "touch" && scale === 1) {
      lbSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, engaged: false };
    }
  });

  function pinchPoints() {
    var ids = Object.keys(pointers);
    if (ids.length < 2) return null;
    var a = pointers[ids[0]], b = pointers[ids[1]];
    return {
      d: Math.hypot(a.x - b.x, a.y - b.y),
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2
    };
  }

  lbStage.addEventListener("pointermove", function (e) {
    if (lbSwipe && e.pointerId === lbSwipe.id) {
      lbSwipe.dx = e.clientX - lbSwipe.x;
      var dy = e.clientY - lbSwipe.y;
      if (!lbSwipe.engaged) {
        if (Math.abs(lbSwipe.dx) > 22 && Math.abs(lbSwipe.dx) > Math.abs(dy) * 1.35) {
          lbSwipe.engaged = true;
          try { lbStage.setPointerCapture(e.pointerId); } catch (err) {}
        } else if (Math.abs(dy) > 22) { lbSwipe = null; return; }
      }
      if (lbSwipe && lbSwipe.engaged) {
        e.preventDefault();
        lbImg.style.transform = "translateX(" + (lbSwipe.dx * 0.6) + "px) scale(1)";
      }
      return;
    }
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var n = Object.keys(pointers).length;
    if (n >= 2 && pinchBase) {
      var pts2 = pinchPoints();
      if (pts2 && pts2.d && pinchBase.d) {
        var target = Math.min(MAX, Math.max(MIN, pinchBase.scale * pts2.d / pinchBase.d));
        zoomAt(pts2.x, pts2.y, target / scale);
      }
    } else if (n === 1 && panning) {
      tx += e.clientX - lastX; ty += e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      apply();
    }
  }, { passive: false });

  function endPointer(e) {
    if (lbSwipe && e.pointerId === lbSwipe.id) {
      var s = lbSwipe; lbSwipe = null;
      lbImg.style.transform = "";
      if (s.engaged) {
        suppressLbClick = true;
        markInteraction();
        if (s.dx < -55) setAngle(current + 1, false);
        else if (s.dx > 55) setAngle(current - 1, false);
        lb.show(ANGLES[current]);
        setTimeout(function () { suppressLbClick = false; }, 60);
      }
      return;
    }
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinchBase = null;
    if (!Object.keys(pointers).length) { panning = false; lbStage.classList.remove("is-panning"); }
  }
  lbStage.addEventListener("pointerup", endPointer);
  lbStage.addEventListener("pointercancel", endPointer);

  lbStage.addEventListener("wheel", function (e) {
    e.preventDefault();
    markInteraction();
    zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.18 : 1 / 1.18);
  }, { passive: false });

  lbStage.addEventListener("dblclick", function (e) {
    if (scale > 1.01) resetTransform();
    else zoomAt(e.clientX, e.clientY, 2.5);
  });

  lbStage.addEventListener("click", function (e) {
    if (suppressLbClick) { suppressLbClick = false; return; }
    if (e.target === lbStage && !e.defaultPrevented) lb.close();
  });

  lbZin.addEventListener("click", function () { zoomCenter(1.5); });
  lbZout.addEventListener("click", function () { zoomCenter(1 / 1.5); });
  lbPrev.addEventListener("click", function () { markInteraction(); setAngle(current - 1, true); });
  lbNext.addEventListener("click", function () { markInteraction(); setAngle(current + 1, true); });
  lbClose.addEventListener("click", lb.close);

  stage.addEventListener("click", function () {
    if (suppressStageClick) { suppressStageClick = false; return; }
    markInteraction();
    lb.open();
  });

  /* one document-level keyboard handler: lightbox first, gallery second */
  document.addEventListener("keydown", function (e) {
    if (lb.isOpen) {
      if (e.key === "Escape" || e.key === "Esc") { lb.close(); }
      else if (e.key === "ArrowLeft") { markInteraction(); setAngle(current - 1, true); }
      else if (e.key === "ArrowRight") { markInteraction(); setAngle(current + 1, true); }
      else if (e.key === "+" || e.key === "=") { zoomCenter(1.5); }
      else if (e.key === "-" || e.key === "_") { zoomCenter(1 / 1.5); }
      return;
    }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        scope && scope.contains && scope.contains(document.activeElement)) {
      markInteraction();
      setAngle(e.key === "ArrowLeft" ? current - 1 : current + 1, true);
    }
  });

  /* warm the other views after the page settles */
  try {
    var warm = function () {
      ANGLES.forEach(function (a, k) {
        if (k === 0) return;
        var im = new Image();
        im.src = srcFor(a, 1200);
      });
    };
    if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 4000 });
    else if (window.addEventListener) window.addEventListener("load", function () { setTimeout(warm, 1200); });
  } catch (e) {}

  /* first paint */
  setAngle(0, false);
})();
