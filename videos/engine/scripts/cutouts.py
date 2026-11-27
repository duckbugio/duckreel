"""Cut every callout out of its screenshot as a transparent PNG (the UI element only, no page background).

Usage: npm run cutouts                    (default reel)
       npm run cutouts -- --reel inbox    (videos/reels/inbox/reel.json)

Reads  reels/<name>/reel.json  ("callouts": rect + optional overrides) and reels/<name>/screens/
Writes engine/public/reels/<name>/cutouts/<id>.png          transparent cutouts used by the video
       engine/public/reels/<name>/cutouts/_screen-<key>.png prepared (recoloured) screens
       engine/src/generated/<name>.cutouts.json              tight bounds + corner radius of every cutout
       out/cutouts/<name>/<id>.png, _all.png                 previews on a checkerboard: look at them
All of it is generated (deterministic) and not committed.

How "auto" works: the rect (+pad) is flood-filled from its border through the page background
(smooth gradients and soft shadows are followed, a crisp edge stops the fill). What is left is the
element. If it is one solid rounded shape, a rounded rectangle is fitted to it (clean edge);
several shapes keep the flood mask; loose text falls back to a rounded card of the whole rect.

Recolour (reel-level, optional): "recolor": [{"from": "#1a7f37", "to": "positive", "tolerance": 16}]
maps one flat UI colour of the screenshots to a colour token of the brand (or a hex) everywhere: on the phone
screen, on cards and on cutouts. Every pixel is treated as `from` blended with white (that is what
anti-aliased white labels and soft edges are), the blend factor is kept and `from` is swapped for
`to`, so white text and icons stay crisp with no fringe. Pixels that are not on the white<->from line
(photos, other colours) are left alone. The prepared screens go next to the cutouts as _screen-<key>.png.

Per-callout overrides in JSON:
  "cutout":    "auto" (default) | "flood" | "rect" | "none"
  "tolerance": 5     max colour step between neighbours that still counts as background
  "edge":      10    local contrast above which a pixel is an edge the fill may not cross
  "pad":       14    how far outside the rect to look for the element's edge (px of the screenshot)
  "radius":    auto  corner radius in screenshot px ("rect": default 28)
  "inset":     0     shave this many px off the edge (use 1 if a light halo is visible)
"""
import json, math, re, sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import ENGINE as ROOT, GENERATED, OUT, PUBLIC, load_brand, load_reel, reel_dir, take_reel  # noqa: E402
SS = 4  # supersampling for anti-aliased masks


def style_tokens():
    """Colour tokens of the brand (STYLE in src/timeline.ts): {name: "#rrggbb"}."""
    return dict(load_brand()["colors"])


def hex_rgb(value, tokens):
    value = tokens.get(value, value)
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", value or ""):
        raise SystemExit(f'recolor: "{value}" is neither a colour token nor a #rrggbb colour')
    return np.array([int(value[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)


def recolor(img: Image.Image, rules, tokens):
    """Swap flat colour `from` for `to`, keeping each pixel's blend with white (see module docstring)."""
    if not rules:
        return img, 0
    px = np.asarray(img, dtype=np.float32)
    changed = 0
    for rule in rules:
        src, dst = hex_rgb(rule["from"], tokens), hex_rgb(rule["to"], tokens)
        tol = float(rule.get("tolerance", 16))
        d = 255.0 - src  # direction white -> from
        a = ((255.0 - px) @ d) / float(d @ d)  # how much `from` is in the pixel
        resid = px - (255.0 - a[..., None] * d)  # what the white<->from model does not explain
        hit = (a > 0.06) & (a < 1.25) & (np.abs(resid).max(axis=-1) <= tol)
        out = 255.0 - a[..., None] * (255.0 - dst) + resid  # same blend, new colour, shading kept
        px = np.where(hit[..., None], out, px)
        changed += int(hit.sum())
    return Image.fromarray(np.clip(px + 0.5, 0, 255).astype(np.uint8), "RGB"), changed


def rrect_mask(w, h, radius, inset=0.0):
    big = Image.new("L", (w * SS, h * SS), 0)
    i = inset * SS
    r = max(0.0, min(radius - inset, (min(w, h) - 2 * inset) / 2)) * SS
    ImageDraw.Draw(big).rounded_rectangle([i, i, w * SS - 1 - i, h * SS - 1 - i], radius=r, fill=255)
    return big.resize((w, h), Image.LANCZOS)


def flood_background(img, tol, glob, edge):
    """L image, 255 where the page background is reachable from the border of `img`.

    A pixel is passable when it is close to its neighbour (tol), not too far from the border
    colour (glob) and does not sit on a crisp edge (local 3x3 contrast > edge). The edge test is
    what keeps the fill from creeping through anti-aliased rounded corners.
    """
    w, h = img.size
    px = img.load()
    contrast = ImageChops.subtract(img.filter(ImageFilter.MaxFilter(3)), img.filter(ImageFilter.MinFilter(3)))
    r, g, b = contrast.split()
    hard = ImageChops.lighter(ImageChops.lighter(r, g), b).load()
    border = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    cols = sorted(px[p] for p in border)
    bg = cols[len(cols) // 2]  # median border colour
    near = lambda c, d, t: abs(c[0] - d[0]) <= t and abs(c[1] - d[1]) <= t and abs(c[2] - d[2]) <= t
    seen = bytearray(w * h)
    q = deque()
    for (x, y) in border:
        if near(px[x, y], bg, tol * 2) and not seen[y * w + x]:
            seen[y * w + x] = 1
            q.append((x, y))
    while q:
        x, y = q.popleft()
        c = px[x, y]
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                d = px[nx, ny]
                if hard[nx, ny] <= edge and near(d, c, tol) and near(d, bg, glob):
                    seen[ny * w + nx] = 1
                    q.append((nx, ny))
    back = Image.frombytes("L", (w, h), bytes(255 if s else 0 for s in seen))
    return back.filter(ImageFilter.MaxFilter(3))  # take back the 1px of background that touches the edge


def keep_inside(fg, rect):
    """Remove shapes that mostly lie outside `rect` (pieces of neighbouring elements)."""
    w, h = fg.size
    px = fg.load()
    x0, y0, x1, y1 = rect
    seen = bytearray(w * h)
    for sy in range(h):
        for sx in range(w):
            if px[sx, sy] and not seen[sy * w + sx]:
                seen[sy * w + sx] = 1
                comp, q, inside = [(sx, sy)], deque([(sx, sy)]), 0
                while q:
                    cx, cy = q.popleft()
                    inside += x0 <= cx < x1 and y0 <= cy < y1
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and not seen[ny * w + nx]:
                            seen[ny * w + nx] = 1
                            comp.append((nx, ny))
                            q.append((nx, ny))
                if inside < 0.5 * len(comp):
                    for cx, cy in comp:
                        px[cx, cy] = 0
    return fg


def corner_radius(mask, box):
    """Median corner radius of the shape in `mask` (L image) inside its bounding box."""
    x0, y0, x1, y1 = box
    px = mask.load()
    rs = []
    for cx, cy, dx, dy in ((x0, y0, 1, 1), (x1 - 1, y0, -1, 1), (x0, y1 - 1, 1, -1), (x1 - 1, y1 - 1, -1, -1)):
        n = 0
        while n < min(x1 - x0, y1 - y0) // 2 and px[cx + dx * n, cy + dy * n] < 128:
            n += 1
        rs.append((n + 0.5) * math.sqrt(2) / (math.sqrt(2) - 1) if n else 0.0)
    rs.sort()
    return min((rs[1] + rs[2]) / 2, min(x1 - x0, y1 - y0) / 2)


def cut(shot: Image.Image, c: dict):
    """-> (RGBA cutout, tight rect dict, radius, mode actually used, note)"""
    W, H = shot.size
    mode = c.get("cutout", "auto")
    x, y, w, h = c["x"], c["y"], c["w"], c["h"]
    inset = float(c.get("inset", 0))
    if mode in ("rect", "none"):
        radius = 0.0 if mode == "none" else float(c.get("radius", 28))
        out = shot.crop((x, y, x + w, y + h)).convert("RGBA")
        out.putalpha(rrect_mask(w, h, radius, inset))
        return out, dict(x=x, y=y, w=w, h=h), radius, mode, ""

    pad = int(c.get("pad", 14))
    tol = int(c.get("tolerance", 5))
    wx0, wy0, wx1, wy1 = max(0, x - pad), max(0, y - pad), min(W, x + w + pad), min(H, y + h + pad)
    win = shot.crop((wx0, wy0, wx1, wy1))
    ww, wh = win.size
    fg = ImageChops.invert(flood_background(win, tol, max(48, tol * 8), int(c.get("edge", 10))))
    fg = fg.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))  # drop 1px specks
    fg = keep_inside(fg, (x - wx0, y - wy0, x - wx0 + w, y - wy0 + h))  # drop neighbours caught by the pad
    box = fg.getbbox()
    filled = fg.histogram()[255] if box else 0
    if not box or filled < 0.02 * ww * wh:
        radius = float(c.get("radius", 28))
        out = shot.crop((x, y, x + w, y + h)).convert("RGBA")
        out.putalpha(rrect_mask(w, h, radius, inset))
        return out, dict(x=x, y=y, w=w, h=h), radius, "rect", "nothing found, used the whole rect"
    bx0, by0, bx1, by1 = box
    bw, bh = bx1 - bx0, by1 - by0
    density = filled / (bw * bh)
    radius = float(c["radius"]) if "radius" in c else corner_radius(fg, box)
    fit = rrect_mask(bw, bh, radius)
    part = fg.crop(box)
    hard_fit = fit.point(lambda v: 255 if v > 127 else 0)
    inter = ImageChops.multiply(part, hard_fit).histogram()[255]
    union = ImageChops.lighter(part, hard_fit).histogram()[255]
    iou = inter / max(1, union)
    tight = dict(x=wx0 + bx0, y=wy0 + by0, w=bw, h=bh)
    out = win.crop(box).convert("RGBA")
    if mode == "auto" and density < 0.5:
        radius = float(c.get("radius", 28))
        out = shot.crop((x, y, x + w, y + h)).convert("RGBA")
        out.putalpha(rrect_mask(w, h, radius, inset))
        return out, dict(x=x, y=y, w=w, h=h), radius, "rect", f"loose content ({density:.0%} solid), used a card"
    if mode == "auto" and iou >= 0.975:
        out.putalpha(rrect_mask(bw, bh, radius, inset))
        return out, tight, radius, "auto", f"rounded shape, fit {iou:.1%}"
    alpha = part.filter(ImageFilter.GaussianBlur(0.7))
    if inset:
        alpha = alpha.filter(ImageFilter.MinFilter(1 + 2 * math.ceil(inset)))
    out.putalpha(alpha)
    note = "flood mask" if mode == "flood" else f"several shapes (fit {iou:.1%}), kept the flood mask"
    return out, tight, radius, "flood", note


def on_checker(img: Image.Image, scale=1.0, margin=40):
    if scale != 1.0:
        img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS)
    w, h = img.width + margin * 2, img.height + margin * 2
    bg = Image.new("RGBA", (w, h), (244, 243, 239, 255))
    d = ImageDraw.Draw(bg)
    for yy in range(0, h, 16):
        for xx in range(0, w, 16):
            if (xx // 16 + yy // 16) % 2:
                d.rectangle([xx, yy, xx + 15, yy + 15], fill=(196, 200, 214, 255))
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    shadow.paste((30, 30, 70, 90), (margin, margin + 10), img.getchannel("A"))
    bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(12)))
    bg.alpha_composite(img, (margin, margin))
    return bg


def main():
    name = take_reel(sys.argv[1:])
    reel = reel_dir(name)
    cfg = load_reel(name)
    pub = PUBLIC / "reels" / name / "cutouts"
    prev = OUT / "cutouts" / name
    GENERATED.mkdir(parents=True, exist_ok=True)
    for d in (pub, prev):
        d.mkdir(parents=True, exist_ok=True)
        for f in d.glob("*.png"):
            f.unlink()
    shots, manifest, previews = {}, {}, []
    tokens = style_tokens()
    for key, file in cfg.get("screens", {}).items():  # prepared screens: recoloured copies the video actually shows
        shots[key], n = recolor(Image.open(reel / file).convert("RGB"), cfg.get("recolor"), tokens)
        shots[key].save(pub / f"_screen-{key}.png")
        if cfg.get("recolor"):
            print(f"screen {key}: recoloured {n} px")
    for cid, c in cfg.get("callouts", {}).items():
        img, tight, radius, mode, note = cut(shots[c["screen"]], c)
        img.save(pub / f"{cid}.png")
        manifest[cid] = {"src": f"reels/{name}/cutouts/{cid}.png", **tight, "radius": round(radius, 1), "mode": mode}
        p = on_checker(img, scale=min(2.0, 520 / img.width))
        p.save(prev / f"{cid}.png")
        previews.append((cid, p))
        print(f"{cid:12s} {mode:5s} {tight['w']:4d}x{tight['h']:<4d} r={radius:5.1f}  {note}")
    (GENERATED / f"{name}.cutouts.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n")
    if not previews:
        print("no callouts")
        return
    # one sheet with everything, 3 columns
    cols, cell = 3, 620
    rows = math.ceil(len(previews) / cols)
    rh = [max((p.height for _, p in previews[r * cols:(r + 1) * cols]), default=0) + 46 for r in range(rows)]
    sheet = Image.new("RGB", (cols * cell, sum(rh)), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    y = 0
    for r in range(rows):
        for k, (cid, p) in enumerate(previews[r * cols:(r + 1) * cols]):
            sheet.paste(p.convert("RGB"), (k * cell + (cell - p.width) // 2, y + 40))
            d.text((k * cell + 12, y + 12), f"{cid}  [{manifest[cid]['mode']}]", fill=(20, 20, 40))
        y += rh[r]
    sheet.save(prev / "_all.png")
    print(f"previews: out/cutouts/{name}/_all.png")


if __name__ == "__main__":
    main()
