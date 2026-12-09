# DESIGN.md: The Agent Trio

## 1. Visual Direction: Midnight Ink, Saffron & Textile Poster
The interface combines a dark **Midnight Ink and Saffron** palette with a tactile **textile poster** language built purely from CSS and inline SVG (no image files or 3D assets).

- **Palette**:
  - Background Canvas: `#0A0C0B` (`--color-canvas`)
  - Surfaces: `#121614` (`--color-surface`) & `#1A1F1C` (`--color-muted`)
  - Borders: `#2A312D` (`--color-subtle`)
  - Primary Text: Warm Bone `#ECE7DA` (`--color-ink`), Muted Stone `#8F978F` (`--color-stone`)
  - Primary Accent / Mastermind: Saffron `#F4A62A` (`--color-mastermind`)
  - Workhorse / Success: Mint `#3FD9B0` (`--color-workhorse`)
  - Devil's Advocate / Danger: Vermilion `#FF5B3A` (`--color-advocate`)

## 2. Type System (All Google Fonts, OFL)
1. `font-display`: **Bricolage Grotesque** (weight `800`, uppercase, tight leading `0.9–0.95`) — giant headlines & section titles.
2. `font-serif`: **Instrument Serif** (italic) — 1–2 emphasised words inside headlines.
3. `font-mono`: **Space Mono** (`12px+`, uppercase, wide tracking) — labels, tags, step numbers, round counters.
4. `font-hand`: **Caveat Brush** (rotated `-3deg` to `3deg`) — short 3–6 word margin annotations only.
5. `font-body`: **Instrument Sans** (`16px` min body copy, `tabular-nums` for `₹` amounts and `HH:MM` times).

## 3. Textile Visual Language (Pure CSS & SVG)
- **Stitched Cards (`.stitched-card`)**: Solid `#2A312D` outer border + `2px dashed` inner stitch inset `8px`, brightening to the card's agent colour on hover.
- **Woven Texture (`.woven-bg`)**: Subtle `45deg`/`-45deg` crosshatch + SVG `feTurbulence` grain.
- **Fabric Labels (`.fabric-label`)**: Swallowtail `clip-path` tags for badges like `Most popular`.
- **Patch Badges (`.patch-badge`)**: Slightly rotated dashed-border patches for validator checks.
- **Running-Stitch Dividers (`.stitch-divider`)** & **Selvedge Strip (`.selvedge-strip`)** on the footer.
- **Gingham Band (`.gingham-band`)** behind the final CTA.
- **Print Stylesheet**: Switches to light paper (`#FAF9F6`) with `font-body` and `font-display` for the plan title.
