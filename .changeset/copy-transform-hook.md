---
"@edv4h/usketch-plugin-tool-select": minor
"@edv4h/usketch-plugin-pages": minor
---

Hosts can rewrite copies before they land on the board. New option
`transformCopy` on `createSelectToolPlugin` (Option/Alt+drag duplicates) and on
`createPagesPlugin` (copying shapes to another page). It receives each copy with
its new id and rewired references, and returns the shape to add, so a host that
treats a copy as newly made can stamp the copier as its author. Also exported:
the `TransformCopy` type, a `transformCopy` argument on `addDragCopies` and
`copyShapesToPage`, and `transformCopy` on `PagesApiDeps`. Duplicating a whole
page does not use it.
