# QR pixel variations

These three editable SVGs explore the smaller QR modules while preserving the
B1 narrower-shoulder person, the three finder frames, and their center squares.
The original master SVG is unchanged.

- `01-sparse.svg`: fewer modules, with a short horizontal pair.
- `02-connected.svg`: longer connected runs of modules.
- `03-balanced.svg`: uniform square modules on a regular spacing grid.

The SVGs retain the original three named layers and transparent negative space.
A small vector clip preserves the original edge immediately beside the head
while allowing the surrounding QR blocks to change. PNG previews use the app's
`#a8edfe` background. `comparison.png` shows the three options together.

Head/body preservation was checked by rendering each SVG at 1254 × 1254 and
comparing the head and body region with the original master; only three
antialiasing pixels differed in each variant.
