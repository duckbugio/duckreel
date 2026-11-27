"""Side by side of cover variants: the full frame, the centred 1:1 crop, and the 210 px thumbnail at its real size.
Usage: cover_compare.py out.png id1 file1 id2 file2 ..."""
import sys
from PIL import Image, ImageDraw, ImageFont

out, args = sys.argv[1], sys.argv[2:]
pairs = list(zip(args[0::2], args[1::2]))
font = None
for f in ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/System/Library/Fonts/Helvetica.ttc"]:
    try:
        font = ImageFont.truetype(f, 24)
        break
    except Exception:
        pass
FULL_W, SQ, TH = 405, 405, 210
cols = []
for label, path in pairs:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    full = im.resize((FULL_W, round(h * FULL_W / w)), Image.LANCZOS)
    sq = im.crop((0, (h - w) // 2, w, (h + w) // 2)).resize((SQ, SQ), Image.LANCZOS)
    th = im.resize((TH, round(h * TH / w)), Image.LANCZOS)
    col = Image.new("RGB", (FULL_W + 16 + SQ + 16 + TH, max(full.height, SQ) + 40), "white")
    d = ImageDraw.Draw(col)
    d.text((6, 6), f"{label}: full, 1:1 crop, 210 px thumbnail", fill=(21, 26, 38), font=font)
    col.paste(full, (0, 40))
    col.paste(sq, (FULL_W + 16, 40))
    col.paste(th, (FULL_W + 16 + SQ + 16, 40))
    cols.append(col)
sheet = Image.new("RGB", (max(c.width for c in cols), sum(c.height for c in cols) + 12 * (len(cols) - 1)), (228, 228, 234))
y = 0
for c in cols:
    sheet.paste(c, (0, y))
    y += c.height + 12
sheet.save(out)
print(f"  compare {out}")
