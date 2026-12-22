# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools[woff]==4.69.1", "brotli==1.2.1", "resvg-py==0.5.0"]
# ///
"""Rebuild the bundled WebKit flag font with uv run scripts/gen-twemoji-sbix.py."""

from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables.sbixGlyph import Glyph
from fontTools.ttLib.tables.sbixStrike import Strike
from resvg_py import svg_to_bytes


fonts = Path(__file__).resolve().parents[1] / "src/assets/fonts"
font = TTFont(fonts / "TwemojiMozilla-flags.woff2", recalcBBoxes=False, recalcTimestamp=False)
glyphs = font.getGlyphSet()
palette = font["CPAL"].palettes[0]
units = font["head"].unitsPerEm
strike = Strike(ppem=64, resolution=72)

# The original designs occupy one em, with the bottom 1/8 below the baseline.
bottom = -units // 8
for name, layers in font["COLR"].ColorLayers.items():
    paths = []
    for layer in layers:
        outline = font["glyf"][layer.name]
        assert 0 <= outline.xMin <= outline.xMax <= units
        assert bottom <= outline.yMin <= outline.yMax <= bottom + units
        pen = SVGPathPen(glyphs)
        glyphs[layer.name].draw(pen)
        color = palette[layer.colorID]
        assert color.alpha == 255
        fill = f"#{color.red:02x}{color.green:02x}{color.blue:02x}"
        paths.append(f'<path fill="{fill}" d="{pen.getCommands()}"/>')
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{strike.ppem}" height="{strike.ppem}" '
        f'viewBox="0 {-bottom - units} {units} {units}">'
        f'<g transform="scale(1,-1)">{"".join(paths)}</g></svg>'
    )
    strike.glyphs[name] = Glyph(
        glyphName=name,
        originOffsetY=bottom * strike.ppem // units,
        graphicType="png ",
        imageData=svg_to_bytes(svg_string=svg, skip_system_fonts=True),
    )

# Preserve the existing cmap, ligature substitutions, glyph IDs and metrics.
del font["COLR"], font["CPAL"]
font["sbix"] = newTable("sbix")
font["sbix"].strikes[strike.ppem] = strike
family = "Zashboard Twemoji Flags Bitmap"
for index in (1, 3, 4, 6):
    font["name"].setName(family.replace(" ", "") if index == 6 else family, index, 3, 1, 0x409)
font.save(fonts / "TwemojiMozilla-flags-sbix.woff2")
