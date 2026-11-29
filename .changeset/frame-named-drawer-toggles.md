---
'@schemastud/frame': minor
---

`FiveRegionEditShell` takes two optional props, `paletteLabel` and `inspectorLabel`, giving the host's own already-translated
name for each region as it reads mid-sentence (`'media library'`). With one passed, the narrow drawer toggle and the level-1
palette rail read "Open :name" / "Close :name" (new lines `region.open` / `region.close`, with translator notes). Omitted or
empty, they keep "Open block palette" / "Open inspector". The narrow toggles are now a spaced pair with `--stud-*` button
chrome on a row of their own in the top bar, so the host's top-bar content keeps the full width; an open toggle is drawn
with an accent border, tint and weight.
