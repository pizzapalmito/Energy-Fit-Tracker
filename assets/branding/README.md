# Energy Fit Tracker icons

The Velocity E in `velocity-e.png` is the opaque, square source for the gold lightning mark introduced in beta.12. iOS supplies the rounded corners.

Run `node scripts/generate-icons.mjs` from the project root to regenerate the PNG files in `public/icons/` with Sharp.

- `velocity-180.png` is the Apple touch icon. `velocity-32.png` is the browser favicon.
- `velocity-192.png` and `velocity-512.png` are the standard web app icons.
- `velocity-maskable-512.png` adds 16 pixels of padding to keep the lightning tips inside the safe circle.

Use fresh filenames in the generator, HTML and web app manifest when replacing the mark. Previously saved icons can remain cached.

## Original crest

`eft-logo-source.png` is the product owner's supplied marble-and-gold Greek EFT crest, selected on 2026-09-20. It is a 1254x1254 PNG with a transparent background; pixel content is unchanged from the supplied file.

This is treated as the product owner's design asset. Independent third-party rights clearance has not been performed.

The old PNG URLs remain available for older builds. Current installs skip them in the offline cache.
