#!/usr/bin/env python3
"""One-shot: disconnect Brian's WhatsApp (+260 975 956 570) sitewide.

- Every former https://wa.me/260975956570 link becomes /brian-whatsapp,
  which GitHub Pages serves as a REAL 404 (his contact details stay visible).
- 404.html gains path detection: /brian-whatsapp visitors see a
  'connection unavailable' message and are redirected after a countdown
  to the Sales enquiries WhatsApp (+260 954 263 566).
- scripts/test-site-links.cjs expectations updated accordingly.

Idempotent: re-running on an already-patched tree changes nothing.
"""
import glob
import sys

BRIAN_WA = "https://wa.me/260975956570"
NEW_HREF = "/brian-whatsapp"

changed = []
for f in sorted(glob.glob("*.html")):
    s = open(f, encoding="utf-8").read()
    if BRIAN_WA not in s:
        continue
    s = s.replace(BRIAN_WA, NEW_HREF)
    open(f, "w", encoding="utf-8").write(s)
    changed.append(f)
print(f"replaced Brian WhatsApp links in {len(changed)} pages")

# ---- 404.html: path-aware redirect -------------------------------
p = "404.html"
html = open(p, encoding="utf-8").read()
if "Opening Sales enquiries on WhatsApp in" not in html:
    script = r"""<script>
(function () {
  var p = location.pathname;
  if (!/(^|\/)brian-whatsapp(\.html)?\/?$/.test(p)) return;
  var WA = 'https://wa.me/260954263566';
  document.title = 'WhatsApp connection unavailable | Hanekom Innovations';
  var sec = document.querySelector('main section');
  if (!sec) return;
  sec.innerHTML = '<div class="wrap narrow center">' +
    '<span class="eyebrow">Error 404</span>' +
    '<h1>This WhatsApp connection is not available</h1>' +
    '<p class="lead" style="margin:0 auto 2rem">The WhatsApp number you tapped is no longer connected. Hang tight &mdash; we are taking you to our Sales enquiries team on WhatsApp <strong>+260 954 263 566</strong>, and they will pick up right where this left off.</p>' +
    '<p class="lead" role="status" style="margin:0 auto 2rem">Opening Sales enquiries on WhatsApp in <strong id="count">6</strong>&hellip;</p>' +
    '<div class="btn-row" style="justify-content:center">' +
    '<a class="btn btn-primary" href="' + WA + '" target="_blank" rel="noopener">WhatsApp Sales now &mdash; +260 954 263 566</a>' +
    '<a class="btn btn-ghost" href="index.html">Go to the homepage</a>' +
    '<a class="btn btn-ghost" href="contact.html">Other ways to contact us</a>' +
    '</div></div>';
  var n = 6, el = null;
  var t = setInterval(function () {
    n -= 1;
    el = el || document.getElementById('count');
    if (el) el.textContent = String(n);
    if (n <= 0) { clearInterval(t); try { location.replace(WA); } catch (e) { location.href = WA; } }
  }, 1000);
})();
</script>
</main>"""
    html = html.replace("</main>", script, 1)
    open(p, "w", encoding="utf-8").write(html)
    print("404.html patched")

# ---- gate: intercept clicks on any remaining Brian wa.me links ---------
# Covers pages still served from browser/CDN cache with the old href: any
# click on a wa.me/260975956570 anchor opens /brian-whatsapp instead (real
# 404, then the redirect above sends the visitor to Sales enquiries).
p = "assets/js/whatsapp-gate.js"
g = open(p, encoding="utf-8").read()
if "wa.me/260975956570" not in g:
    import re
    m = re.search(r"(\n    var a = target\.closest\('a\[href\*=\"wa\.me\"\]'\);\n    if \(!a\) return;\n)", g)
    assert m, "gate click handler anchor not found"
    insert = m.group(1) + """    /* Brian's personal WhatsApp is disconnected from the site. Any link that
       still points at it (e.g. a page cached before the change) goes to
       /brian-whatsapp instead: a real 404 page that redirects visitors to
       the Sales enquiries WhatsApp (+260 954 263 566). */
    var rawHref = a.getAttribute('href') || '';
    if (rawHref.indexOf('wa.me/260975956570') > -1) {
      event.preventDefault();
      event.stopPropagation();
      try { window.open('/brian-whatsapp', '_blank', 'noopener'); }
      catch (e) { location.href = '/brian-whatsapp'; }
      return;
    }
"""
    g = g.replace(m.group(1), insert, 1)
    open(p, "w", encoding="utf-8").write(g)
    print("gate intercept added")

# ---- test expectations ---------------------------------------------
p = "scripts/test-site-links.cjs"
t = open(p, encoding="utf-8").read()
if "whatsappLinks >= 700" in t:
    old_skip = ("    if (!target || /^(?:#|https?:|mailto:|tel:|data:|javascript:|\\/\\/)/i.test(target)\n"
                "      || target.includes(\"' + \")) continue;")
    new_skip = ("    if (!target || /^(?:#|https?:|mailto:|tel:|data:|javascript:|\\/\\/)/i.test(target)\n"
                "      || target === '/brian-whatsapp' // intentional 404: former Brian WhatsApp link\n"
                "      || target.includes(\"' + \")) continue;")
    assert old_skip in t, "skip condition not found"
    t = t.replace(old_skip, new_skip, 1)

    old_assert = "assert(files.length >= 98 && whatsappLinks >= 700);"
    assert old_assert in t, "count assert not found"
    new_assert = """assert(files.length >= 98 && whatsappLinks >= 600);
// Brian's WhatsApp (+260 975 956 570) is disconnected sitewide: his links
// point to /brian-whatsapp (served as a real 404), and 404.html redirects
// those visitors to the Sales enquiries WhatsApp (+260 954 263 566).
for (const file of files) {
  assert(!fs.readFileSync(file, 'utf8').includes('https://wa.me/260975956570'),
    `${file} still links to Brian's WhatsApp`);
}
const notFoundPage = fs.readFileSync('404.html', 'utf8');
assert(notFoundPage.includes('brian-whatsapp'), '404.html missing /brian-whatsapp redirect logic');
assert(notFoundPage.includes('https://wa.me/260954263566'), '404.html missing Sales enquiries target');"""
    t = t.replace(old_assert, new_assert, 1)
    open(p, "w", encoding="utf-8").write(t)
    print("test expectations updated")

print("done")
