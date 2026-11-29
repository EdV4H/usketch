---
"@edv4h/usketch-plugin-dice": minor
---

Dice and trays can be exported as images. A tray now has an export look (its
last result, drawn without hooks) and a die's default export look, `ExportDie`,
draws its numbers as text instead of SVG `<text>`, so Satori (PNG export) can
draw both. New option `renderTrayForExport`.
