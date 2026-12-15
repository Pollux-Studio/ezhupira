"""Prepares the artwork for the pre-order stamps (drawn by lib/stamp.tsx) from the painting:

  assets/stamp/art.jpg       the square crop behind the QR code
  assets/stamp/art-luma.json how light the art is under each QR square (so dots are only drawn
                             where the art doesn't already read as light)
  assets/stamp/story-bg.jpg  the painting's sky, 9:16, behind the Instagram story

Usage (from the repo root), only if the painting or the crop changes:
    python scripts/render-stamp-art.py
"""
import json

from PIL import Image

N = 29  # QR squares per side (version 3); same as MODULES in lib/stamp.tsx
# The crop in public/kalaimagal.jpg. Its top is set so the code's checkerboard line passes above
# her face, not across it.
LEFT, TOP, SIDE = 360, 60, 1750

art = Image.open("public/kalaimagal.jpg").convert("RGB").crop((LEFT, TOP, LEFT + SIDE, TOP + SIDE))
art = art.resize((N * 32, N * 32), Image.LANCZOS)
art.save("assets/stamp/art.jpg", quality=88)
luma = art.convert("L").resize((N, N), Image.BOX)
json.dump([[luma.getpixel((x, y)) for x in range(N)] for y in range(N)], open("assets/stamp/art-luma.json", "w"))

sky = Image.open("public/kalaimagal-bg.jpg").convert("RGB")
# Only the upper part: lower down the painting has stray brush marks.
h = round(sky.height * 0.62)
w = round(h * 9 / 16)
left = (sky.width - w) // 2
sky.crop((left, 0, left + w, h)).resize((1080, 1920), Image.LANCZOS).save("assets/stamp/story-bg.jpg", quality=85)
