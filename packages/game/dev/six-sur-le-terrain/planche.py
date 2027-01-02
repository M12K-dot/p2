"""Assemble des captures en une planche : python3 planche.py sortie.png colonnes largeur fichier…"""
import sys
from PIL import Image
out, cols, wide, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert("RGB") for f in files]; ims = [i.resize((wide, round(i.height * wide / i.width))) for i in ims]
h = max(i.height for i in ims); rows = -(-len(ims) // cols); sheet = Image.new("RGB", (cols * (wide + 6), rows * (h + 6)), "#888")
for k, i in enumerate(ims): sheet.paste(i, ((k % cols) * (wide + 6), (k // cols) * (h + 6)))
sheet.save(out)
