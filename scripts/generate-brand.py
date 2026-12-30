"""Original PITWALL mark. Requires Pillow only when regenerating PNGs."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1] / "public" / "brand"
root.mkdir(parents=True, exist_ok=True)
# A forward-leaning P and parallel pit-lane stripe; neutral white, signal red.
# Draw at 4x resolution then reduce for crisp small icons.
scale = 4
canvas = Image.new("RGB", (512 * scale, 512 * scale), "#111418")
draw = ImageDraw.Draw(canvas)
def poly(points, colour):
    draw.polygon([(round((256 + (x - 256) * 1.14) * scale), round((256 + (y - 232) * 1.14) * scale)) for x, y in points], fill=colour)

poly([(80, 350), (145, 115), (305, 115), (348, 157), (319, 251),
      (201, 251), (173, 350)], "#F4F6F8")
poly([(208, 174), (277, 174), (285, 182), (277, 203), (200, 203)], "#111418")
# Two angular bars suggest the edge of a pit lane and forward motion.
poly([(327, 282), (373, 282), (354, 350), (308, 350)], "#F05B57")
poly([(391, 282), (430, 282), (411, 350), (372, 350)], "#F05B57")
for name, size in [("pitwall-icon.png", 512), ("apple-touch-icon.png", 180), ("favicon.png", 32)]:
    canvas.resize((size, size), Image.Resampling.LANCZOS).save(root / name, optimize=True)
