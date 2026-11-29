---
'@schemastud/ui': minor
---

Adds `useScrollHint(axis)` and `scrollHintMask`. A scroll container gets `data-scroll-hint="start|end|both"` and a 24px `mask-image` fade at each edge with more content beyond it, and nothing when it fits or cannot scroll. `SidebarContent` uses it, so a rail cut by a short viewport fades at the cut. It still forwards a caller's `ref`.
