# @edv4h/usketch-plugin-dice

## 0.2.0

### Minor Changes

- 74d31f9: Dice and trays can be exported as images. A tray now has an export look (its
  last result, drawn without hooks) and a die's default export look, `ExportDie`,
  draws its numbers as text instead of SVG `<text>`, so Satori (PNG export) can
  draw both. New option `renderTrayForExport`.

## 0.1.0

### Minor Changes

- 531039d: New plugin `@edv4h/usketch-plugin-dice`: dice (`dice`) that tumble when tossed, flicked or shaken, and dice trays (`dice-tray`), boxes with walls and a felt floor that keep them close. Whoever rolls runs the physics (cannon-es) to the end and writes where the dice stop and the recorded track in one go, outside undo; everyone plays the same tumble back. Standard d4–d20 and d100 are built in, any convex die can be added from its face planes, the look is replaceable, and a `decide` hook can choose the faces (the model is turned onto itself so the tumble stays the same).
