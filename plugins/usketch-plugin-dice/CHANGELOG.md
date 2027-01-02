# @edv4h/usketch-plugin-dice

## 0.3.3

### Patch Changes

- Updated dependencies [75943aa]
- Updated dependencies [603f984]
  - @edv4h/usketch-store@3.16.3
  - @edv4h/usketch-shape-utils@2.5.2

## 0.3.2

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2
  - @edv4h/usketch-shape-utils@2.5.1

## 0.3.1

### Patch Changes

- Updated dependencies [1dce01c]
  - @edv4h/usketch-shape-utils@2.5.0

## 0.3.0

### Minor Changes

- 89a01e6: 「Add dice tray」「Add a die」の操作ロジックを HUD の run から純関数 `addDiceTray` / `addDie`（`{ store, specs, commands?, random? }` を受け取る）に出して export。HUD のアクションとサービス（`DiceApi.addTray` / `addDie`）は同じ関数を呼ぶ。挙動は変わらない。

## 0.2.1

### Patch Changes

- 7cbe17f: 画面中央のワールド座標を、手書きの `getScreenSize` + `screenToWorld` ではなく共通の `screenCenterWorld` で求めるようにした（dice のトレイ追加位置、start-position の「今の表示をスタート位置に」）。挙動の変化なし。
- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-store@3.16.1
  - @edv4h/usketch-shape-utils@2.4.16

## 0.2.0

### Minor Changes

- 74d31f9: Dice and trays can be exported as images. A tray now has an export look (its
  last result, drawn without hooks) and a die's default export look, `ExportDie`,
  draws its numbers as text instead of SVG `<text>`, so Satori (PNG export) can
  draw both. New option `renderTrayForExport`.

## 0.1.0

### Minor Changes

- 531039d: New plugin `@edv4h/usketch-plugin-dice`: dice (`dice`) that tumble when tossed, flicked or shaken, and dice trays (`dice-tray`), boxes with walls and a felt floor that keep them close. Whoever rolls runs the physics (cannon-es) to the end and writes where the dice stop and the recorded track in one go, outside undo; everyone plays the same tumble back. Standard d4–d20 and d100 are built in, any convex die can be added from its face planes, the look is replaceable, and a `decide` hook can choose the faces (the model is turned onto itself so the tumble stays the same).
