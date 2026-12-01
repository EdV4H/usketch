---
"@edv4h/usketch-connector-anchor": minor
"@edv4h/usketch-plugin-shape-connector": minor
---

feat(shape-connector): add a connector line style (solid / dashed / dotted).

`ConnectorShapeData.lineStyle` (`"solid" | "dashed" | "dotted"`, unset = solid) draws the line with a stroke dash pattern that scales with the stroke width; arrow heads stay solid. The `connector:line-style` action sets it on the selected connector (undoable via `createBatchUpdateShapesCommand`), and `LineStyle` is exported from both packages.
