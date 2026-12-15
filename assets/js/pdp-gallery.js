/* ==========================================================================
   PDP multi-angle gallery + zoom lightbox — 100% POLYESTER WORKSUIT (P03)
   - thumbnail buttons switch the main image between 4 angles
   - clicking the main image opens a zoomable lightbox
   - wheel / buttons / double-click zoom, drag to pan, pinch on touch
   - Arrow keys change angle, Escape closes, +/− zoom, focus is managed
   No dependencies. Progressive enhancement only — no JS, the page still works.
   ========================================================================== */
(function () {
  "use strict";

  var wrap = document.getElementById("pdp-gallery");
  if (!wrap) return;

  var ANGLES = ["front", "back", "left", "right"];
  var LABELS = { front: "Front view", back: "Back view", left: "Left side view", right: "Right side view" };
  var NAME = "100% POLYESTER WORKSUIT";
  var BASE = "assets/cat/P03-";

  var stage = document.getElementById("pg-stage");
  var mainPic = document.getElementById("pg-main");
  var thumbs = Array.prototype.slice.call(wrap.querySelectorAll(".pg-thumb"));
  if (!stage || !mainPic || !thumbs.length) return;

  var current = 0;
  var countEl = document.getElementById("pg-count");

  function srcFor(angle, size) { return BASE + angle + "-" + size + ".webp"; }

  function setAngle(i, updateLightbox) {
    current = ((i % ANGLES.length) + ANGLES.length) % ANGLES.length;
    var a = ANGLES[current];
    var srcset = srcFor(a, 400) + " 400w, " + srcFor(a, 1200) + " 1200w";
    var source = mainPic.querySelector("source");
    var img = mainPic.querySelector("img");
    if (source) source.setAttribute("srcset", srcset);
    if (img) {
      img.setAttribute("src", srcFor(a, 1200));
      img.setAttribute("srcset", srcset);
      img.setAttribute("alt", NAME + " \u2014 " + LABELS[a].toLowerCase());
    }
    stage.setAttribute("aria-label", "Zoom in: " + NAME + ", " + LABELS[a]);
    if (countEl) countEl.textContent = (current + 1) + " / " + ANGLES.length + " \u00b7 " + LABELS[a];
    thumbs.forEach(function (t, k) {
      t.classList.toggle("is-active", k === current);
      if (k === current) t.setAttribute("aria-current", "true");
      else t.removeAttribute("aria-current");
    });
    if (updateLightbox && lb.isOpen) lb.show(a);
  }

  thumbs.forEach(function (t, k) {
    t.addEventListener("click", function () { setAngle(k, true); });
  });

  /* ---------------- lightbox ---------------- */
  var lbRoot = document.getElementById("pg-lb");
  var lb = { isOpen: false };

  if (lbRoot) {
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

    /* drag / pinch with pointer events */
    var pointers = {};
    var pinchBase = null, panning = false, lastX = 0, lastY = 0;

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
      }
    });
    lbStage.addEventListener("pointermove", function (e) {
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
    });
    function endPointer(e) {
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length < 2) pinchBase = null;
      if (!Object.keys(pointers).length) { panning = false; lbStage.classList.remove("is-panning"); }
    }
    lbStage.addEventListener("pointerup", endPointer);
    lbStage.addEventListener("pointercancel", endPointer);

    lbStage.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.18 : 1 / 1.18);
    }, { passive: false });

    lbStage.addEventListener("dblclick", function (e) {
      if (scale > 1.01) resetTransform();
      else zoomAt(e.clientX, e.clientY, 2.5);
    });

    lbStage.addEventListener("click", function (e) {
      if (e.target === lbStage && !e.defaultPrevented) lb.close();
    });

    lbZin.addEventListener("click", function () { zoomCenter(1.5); });
    lbZout.addEventListener("click", function () { zoomCenter(1 / 1.5); });
    lbPrev.addEventListener("click", function () { setAngle(current - 1, true); });
    lbNext.addEventListener("click", function () { setAngle(current + 1, true); });
    lbClose.addEventListener("click", lb.close);

    document.addEventListener("keydown", function (e) {
      if (!lb.isOpen) return;
      if (e.key === "Escape" || e.key === "Esc") { lb.close(); }
      else if (e.key === "ArrowLeft") { setAngle(current - 1, true); }
      else if (e.key === "ArrowRight") { setAngle(current + 1, true); }
      else if (e.key === "+" || e.key === "=") { zoomCenter(1.5); }
      else if (e.key === "-" || e.key === "_") { zoomCenter(1 / 1.5); }
    });

    stage.addEventListener("click", lb.open);
  }

  /* warm the other angles after the page settles */
  try {
    var warm = function () {
      ANGLES.forEach(function (a) {
        if (a === "front") return;
        var im = new Image();
        im.src = srcFor(a, 1200);
      });
    };
    if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 4000 });
    else if (window.addEventListener) window.addEventListener("load", function () { setTimeout(warm, 1200); });
  } catch (e) {}
})();
