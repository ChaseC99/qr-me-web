# Complete QR patterns, then a person mask

These studies rebuild the entire QR field before considering the person.
There is no custom head surround, right-side rail, or shoulder border.

| Pattern | Before masking | With the approved person mask |
| --- | --- | --- |
| Chunkier 15 × 15 grid | `chunky-complete.svg` | `chunky-masked.svg` |
| Finer 21 × 21 grid | `fine-complete.svg` | `fine-masked.svg` |

Each SVG has a 1024 × 1024 canvas and a shared `0 0 1254 1254` viewBox.
`comparison.png` shows both densities before and after masking. PNG previews
use the app background `#a8edfe`; the SVG backgrounds remain transparent.

The complete pattern contains separately named data-pixel, finder-frame and
finder-center groups. Each masked version uses the exact same underlying
pattern, with a separate vector mask defined in `defs`. The approved person
shape is also exported as `person-mask.svg`, extending below the artwork so
the body stays open at the bottom.

The chunkier pattern is a deterministic complete grid (seed 46). The finer
pattern uses a matrix produced by the existing `qrcode-generator` dependency,
with rounded logo geometry. Both patterns are stored in `pattern-data.json`.
The head/body does not influence either pattern's pixel placement.

`validation.json` confirms that the pattern geometry is identical before and
after masking, that pixels outside the person mask are unchanged, and that
the person cutout is transparent. Earlier logo versions are preserved.
