# Stylized version of the supplied QR code

The 21 × 21 module matrix was recovered directly from the user's reference
image. Reconstructing that matrix reproduces all 903 × 903 artwork pixels
exactly. The design keeps that pixel layout while rounding the finder frames,
finder centers, and the outside corners of connected module groups.

- `stylized-qr.svg`: complete stylized QR pattern.
- `stylized-qr-person.svg`: complete pattern with the unchanged person cutout.
- `stylized-qr-person-defined.svg`: adds a thin exterior person contour on
  its own optional layer to keep the head and shoulders readable across gaps.

The definition layer adds 8 viewBox units outside the person silhouette and is
clipped to the QR artwork bounds. It does not change the person cutout or add
the former rectangular border. Hide `person-definition` to return to the pure
masked version. The underlying QR group has separate data-pixel, finder-frame,
and finder-center groups.

All SVGs are transparent and use a shared 1024 × 1024 canvas with
`viewBox="0 0 1254 1254"`. PNG previews use the app's `#a8edfe` background.
`comparison.png` shows the complete pattern and the version with a clearer
person. The recovered matrix and validation results are stored in
`pattern-data.json` and `validation.json`.

Previous logo designs are preserved.
