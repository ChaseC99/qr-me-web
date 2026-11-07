# Right-edge QR variations

These options start from the original `public/logo-negative-space-b1.svg`,
preserving its QR modules, finder frames, finder centers, and person contour.
Only the black border and blue slot on the person's right are varied.

- `01-stepped.svg` — two shallow rounded notches along the outside edge.
- `02-broken.svg` — open gaps create a separate pixel beside the head.
- `03-staggered.svg` — alternating notches and a crossbar through the slot.

SVGs retain the three original named layers, transparent cutouts, and the shared
1024 × 1024 canvas. The edge cutouts use an even-odd vector clip, with no raster
images or background-colored overlays. PNG previews use `#a8edfe`.
`comparison.png` includes the unchanged original alongside all three variants.

`validation.json` records comparison against the original SVG at 1254 × 1254.
The original QR module and finder-center groups and all original vector path
coordinates are identical. The person's silhouette matches in a raster check
at alpha threshold 128; vector clipping causes minor antialiasing differences.
The original master SVG and the earlier explorations remain unchanged.
