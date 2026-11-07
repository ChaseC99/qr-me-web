# QRMe layered glass source assets

`QRMe-Layered.icon` uses four levels, back to front:

1. Native blue base: `#279DC6`.
2. `01-qr-background.svg`: `#70CBE5` plate at `(145,153)`, size `960 × 960`, corner radius `95`.
3. `02-qr-pixels.svg`: `#C0EFF9` complete stylized QR, scaled around `(625,633)` to `840 × 840`. Its bounds are `(205,213)` through `(1045,1053)`, leaving a 60-unit quiet zone inside the plate.
4. `03-person.svg`: near-white `#F5FDFF` person. The approved head and shoulder contour is preserved; the lower torso extends to `y=1113`, flush with the plate bottom.

All assets use a 1024 × 1024 canvas with `viewBox="0 0 1254 1254"` and identical Composer scale/offset. No thin outline, embedded raster, mask, filter, or baked shadow is included. Glass and shadows are native Composer effects.

The deeper base blue provides enough tonal separation for progressively lighter layers. `flat-composite.svg` and `.png` show the underlying vectors; `composer-preview.png` shows the actual native rendering. `validation.json` records the geometry and palette. The original `QRMe.icon` is preserved.
