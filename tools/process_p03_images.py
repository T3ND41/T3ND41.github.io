#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fetch the four client-supplied worksuit photos, process them into
catalogue-ready square assets and write them into assets/cat + assets/thumb.

Angles:
  front  - buttons and chest pocket facing camera
  back   - back seam and rear pockets
  left   - left side profile
  right  - right side profile
"""
import io
import os
import urllib.request

from PIL import Image

SOURCES = {
    "front": "https://z-cdn-media.chatglm.cn/files/aa6021ae-8bf8-4227-b089-d93778602d52.png?auth_key=1897314490-ca34b8df8340475a9ad15b1eb99356ed-0-24523da7600debfe2ccce8071aeae358",
    "back": "https://z-cdn-media.chatglm.cn/files/6b42b89e-97c0-4f5a-ab2e-1097455c4598.png?auth_key=1897314542-1d064a3574454eee8fe47c78f69997b9-0-9bffff4ebc2a1d04fe505dbee2be4fba",
    "left": "https://z-cdn-media.chatglm.cn/files/ad031788-fc66-4ad2-a408-3af3fe91cebc.png?auth_key=1897314517-8de4c80c1d3846dda2175018dce517a5-0-8c1ea9132881f1c68164bd118fd457",
    "right": "https://z-cdn-media.chatglm.cn/files/14788355-c13e-4b74-aa32-be260f9efd2c.png?auth_key=1897314500-4be723d6bfad4f308f054e93c3f9b0db-0-28161efce94c455a4b236ddcb1806547",
}


def fetch(url):
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"},
    )
    with urllib.request.urlopen(req, timeout=90) as r:
        data = r.read()
    if len(data) < 50000 or data[:8] != b"\x89PNG\r\n\x1a\n":
        raise RuntimeError("bad download for %s (%d bytes)" % (url[:80], len(data)))
    return data


def content_square(im):
    """Flatten on white, crop to garment bbox + margin, pad to square."""
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    px = im.load()
    W, H = im.size
    minx, miny, maxx, maxy = W, H, -1, -1
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            r, g, b = px[x, y]
            if r < 245 or g < 245 or b < 245:
                if x < minx:
                    minx = x
                if x > maxx:
                    maxx = x
                if y < miny:
                    miny = y
                if y > maxy:
                    maxy = y
    if maxx <= minx:
        raise RuntimeError("no content found")
    cw, ch = maxx - minx, maxy - miny
    mx = max(8, int(cw * 0.08))
    my = max(8, int(ch * 0.04))
    x0, y0 = max(0, minx - mx), max(0, miny - my)
    x1, y1 = min(W, maxx + 1 + mx), min(H, maxy + 1 + my)
    im = im.crop((x0, y0, x1, y1))
    w, h = im.size
    side = max(w, h)
    sq = Image.new("RGB", (side, side), (255, 255, 255))
    sq.paste(im, ((side - w) // 2, (side - h) // 2))
    return sq


def main():
    os.makedirs("assets/cat", exist_ok=True)
    os.makedirs("assets/thumb", exist_ok=True)
    written = []
    for angle, url in SOURCES.items():
        print("fetching", angle, "...", flush=True)
        im = Image.open(io.BytesIO(fetch(url)))
        sq = content_square(im)
        big = sq.resize((1200, 1200), Image.LANCZOS)
        small = sq.resize((400, 400), Image.LANCZOS)
        p1200 = "assets/cat/P03-%s-1200.webp" % angle
        p400 = "assets/cat/P03-%s-400.webp" % angle
        big.save(p1200, "WEBP", quality=85, method=6)
        small.save(p400, "WEBP", quality=85, method=6)
        written += [p1200, p400]
        if angle == "front":
            big.save("assets/cat/P03-1200.webp", "WEBP", quality=85, method=6)
            small.save("assets/cat/P03-400.webp", "WEBP", quality=85, method=6)
            big.save("assets/cat/P03.jpg", "JPEG", quality=87, optimize=True)
            thumb = sq.resize((96, 96), Image.LANCZOS)
            thumb.save("assets/thumb/P03.webp", "WEBP", quality=80, method=6)
            written += ["assets/cat/P03-1200.webp", "assets/cat/P03-400.webp", "assets/cat/P03.jpg", "assets/thumb/P03.webp"]
    for p in written:
        sz = os.path.getsize(p)
        if sz < 1000:
            raise RuntimeError("suspiciously small output: %s (%d bytes)" % (p, sz))
        print("wrote %-40s %6d bytes" % (p, sz))
    print("image processing complete:", len(written), "files")


if __name__ == "__main__":
    main()
