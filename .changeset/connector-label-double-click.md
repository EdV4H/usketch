---
"@edv4h/usketch-shared": minor
"@edv4h/usketch-plugin-tool-select": patch
---

fix(tool-select): emit `shape:clicked` so a connector's label can be edited by double-click.

`@edv4h/usketch-plugin-shape-connector` has listened for `shape:clicked` since the label editor was added, but nothing ever emitted it, so the inline label editor never opened. The select tool now emits `{ shapeId }` when it is pressed on a shape, and `CoreEventMap` declares the event.
