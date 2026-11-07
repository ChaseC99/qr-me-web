# QRMe — soft blue QR, near-black person

`qrme-soft-blue-near-black.svg` is the new layered master, reconstructed from `output/imagegen/satin-accent-concepts/soft-blue-near-black.png`. It contains native vector paths, editable gradients, and optional SVG shading filters; no raster image is embedded.

The three named layers, back to front, are:

1. **App blue background** — the rounded icon base, with a soft glass rim. The flat source uses the app color `#A8EDFE`.
2. **Soft blue QR** — three finder frames and centers, connected blocks, and individual modules. Every component has a descriptive ID. Flat fill: `#397F9F`.
3. **Near-black person** — a continuous head-and-shoulders silhouette, clipped at the icon edge. The subtle satin highlights are separate fills. Flat fill: `#1B1B1B`.

All SVGs share a **1024 × 1024** canvas and `viewBox="0 0 1024 1024"`. Inkscape layer metadata is included; other editors can use the named groups. Shared editable geometry and appearance definitions are in `<defs>`.

- `qrme-soft-blue-near-black-flat.svg` retains the same three layers and geometry with solid fills and no shading filters.
- `flat-layers/` contains separate full-canvas SVGs for each layer, ready for future material experiments. Keep the same scale and placement for each.
- `qrme-soft-blue-near-black.png` is the transparent full-size render; `preview.png` adds a neutral presentation background.
- `build-svg.mjs` regenerates these assets with Node and Sharp.

The vector geometry follows the selected raster concept closely. The glass and satin finish is an editable SVG approximation of the generated lighting. Existing SVGs and Icon Composer documents were not changed, and no new Composer document was created.
