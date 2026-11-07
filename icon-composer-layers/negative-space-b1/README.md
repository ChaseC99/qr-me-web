# QRMe — negative-space B1, narrower shoulders

The combined layered SVG is [`../../public/logo-negative-space-b1.svg`](../../public/logo-negative-space-b1.svg).
It reproduces `output/imagegen/negative-space-refinements/b1-narrower-shoulders.png`.
The previous logo SVGs and `QRMe.icon` bundle are preserved.

## Layers

Import these files in order, preserving their shared canvas and alignment:

1. `01-qr-modules.svg` — QR frames and connecting/detached modules.
2. `02-qr-centers.svg` — the three finder-center squares.
3. `03-person-surround.svg` — the black shape defining the negative-space head and shoulders.

All exports have a 1024 × 1024 canvas and `viewBox="0 0 1254 1254"`.
Their black artwork consists of filled, editable cubic Bézier paths. The combined
SVG has the same three named groups, also marked as layers for Inkscape.

The person is a **transparent cutout**, not a white shape or a separate positive
avatar. Recolor the black layers together and choose any background color in
Icon Composer. Keep all layers at the same scale and position to preserve the
cutout. Adjacent layers overlap slightly inside the black silhouette to prevent
hairline seams. There are no embedded images, masks, strokes or white overlays.

`preview.png` is a white-background rendering of the SVG. The comparison image
and geometry validation results are in this folder as `comparison.png` and
`validation.json`. The geometry was refined through successive renders and
checked against the reference at its native 1254 × 1254 size; the source's faint
raster texture is intentionally replaced with solid black.
