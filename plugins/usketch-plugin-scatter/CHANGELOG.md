# @edv4h/usketch-plugin-scatter

## 0.3.9

### Patch Changes

- Updated dependencies [603f984]
  - @edv4h/usketch-shape-utils@2.5.2

## 0.3.8

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-shape-utils@2.5.1

## 0.3.7

### Patch Changes

- Updated dependencies [1dce01c]
  - @edv4h/usketch-shape-utils@2.5.0

## 0.3.6

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-shape-utils@2.4.16

## 0.3.5

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-shape-utils@2.4.15

## 0.3.4

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-shape-utils@2.4.14

## 0.3.3

### Patch Changes

- 56a137e: 読み取り専用のページ（見るだけの人）を足した。
  
  - `BoardStore` に `isReadOnly` / `setReadOnly` / `applyExternal`（任意）。読み取り専用のあいだ、閲覧者自身の Shape の追加・変更・削除は止まり、同期で届く他の人の変更と保存したものの読み込みだけが `applyExternal(store, fn)` で通る。読むときは `isReadOnly(store)`。
  - `createApp` は `page.edit` が無いと読み取り専用で開き、権限が変わったら追う（`readOnly: true` で権限に関係なく読み取り専用にもできる。そのとき `app.permissions` も `page.edit` を不可と答える）。
  - `ToolDefinition.readOnlySafe`: 読み取り専用のページでも使えるツール（select・pan・laser・spotlight・reactions・effect-ripple・spatial-chat）。それ以外のツールには切り替わらず、HUD のツール欄にも出ない（`isToolUsable(store, tool)`）。
  - 選択ツールは読み取り専用では選ぶだけ（移動・リサイズ・回転・他のプラグインのハンドルを出さない）。
  - 同期（sync-localstorage-yjs / sync-ywebsocket）は doc からストアへ入れるときに `applyExternal` を使う。
  - ページを変える HUD の操作に `requires: "page.edit"` を付けた（図形・カード・卓・タイマー・グループ・標高など）。見るだけの人には出ない。
- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-shape-utils@2.4.13

## 0.3.2

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-shape-utils@2.4.12

## 0.3.1

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-shape-utils@2.4.11

## 0.3.0

### Minor Changes

- 6fdf40a: `scatter()` can now start from a bare point: `origin: { point, radius? }` (used when no `seedId` is given; pattern sees `seedCenter = point` and `seedBounds` = the circle's box). `occupiedIn` (a box, checked against each shape's own bounds) and `occupiedFilter` (a predicate) narrow `PatternContext.occupied`, so a tool can avoid only the shapes around where it scatters and let items land on frames or backgrounds. Existing calls behave as before.

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-shape-utils@2.4.10

## 0.2.16

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-shape-utils@2.4.9

## 0.2.15

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-shape-utils@2.4.8

## 0.2.14

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-shape-utils@2.4.7

## 0.2.13

### Patch Changes

- Updated dependencies [4a0ff52]
- Updated dependencies [8ff6829]
- Updated dependencies [1884f5a]
- Updated dependencies [2f8aab7]
- Updated dependencies [1db8c0c]
- Updated dependencies [34232b1]
- Updated dependencies [458decc]
- Updated dependencies [b86508c]
- Updated dependencies [77babb1]
- Updated dependencies [4846cdc]
- Updated dependencies [7b1ec3c]
- Updated dependencies [cf04198]
- Updated dependencies [5916c16]
- Updated dependencies [b41ea96]
- Updated dependencies [d0635ab]
  - @edv4h/usketch-shared@4.25.0
  - @edv4h/usketch-shape-utils@2.4.6

## 0.2.12

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-shape-utils@2.4.5

## 0.2.11

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-shape-utils@2.4.4

## 0.2.10

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-shape-utils@2.4.3

## 0.2.9

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-shape-utils@2.4.2

## 0.2.8

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-shape-utils@2.4.1

## 0.2.7

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-shape-utils@2.4.0

## 0.2.6

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-shape-utils@2.3.1

## 0.2.5

### Patch Changes

- Updated dependencies [083ff59]
- Updated dependencies [7856e60]
- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shape-utils@2.3.0
  - @edv4h/usketch-shared@4.17.0

## 0.2.4

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-shape-utils@2.2.12

## 0.2.3

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-shape-utils@2.2.11

## 0.2.2

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-shape-utils@2.2.10

## 0.2.1

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-shape-utils@2.2.9

## 0.2.0

### Minor Changes

- 3ffac1e: 「新規Shapeを生成してぶちまける」HUD アクションを追加。

  選択した Shape の**コピーを N 個生成して散らす**（関連 Shape が無くても新規生成パスを体験できる）。HUD の「ぶちまけ設定」に **生成数 (`spawnCount`)** を追加し、`scatter:spawn` アクションで実行。種を複製して new-item を組み立てる純関数 `cloneSeedItems(store, seedId, count)` を公開 export に追加。

## 0.1.0

### Minor Changes

- b638b7a: 新プラグイン `@edv4h/usketch-plugin-scatter` — 関連する Shape を「ぶちまける」拡張可能な scatter エンジン。

  選択した 1 つの Shape を起点に、**関連する Shape（および新規生成した Shape）**を外へ散らす。1 つの undoable コマンドで適用し、任意でアニメーション付き。
  - **関連はプラガブル**: 明示 `items`（既存 id ∪ 新規 spec）を渡すか、リゾルバ（組込 `connectors` / `children`、または `registerResolver` で追加）で導出。新規 Shape はその場で生成して散らせる。
  - **レイアウトはパターン選択式**: `radial` / `scatter`（ランダム＋回転・種付き乱数で再現可能）/ `unoverlap`（`findFreePosition` に委譲した非重なり）/ `grid`。`registerPattern` で拡張。
  - **アニメーション可変**: `animate` / `durationMs` / `easing` の飛び散り tween（生書き込み→最終 1 コマンドで冪等コミット）。
  - HUD に「ぶちまけ設定」＋「関連Shapeをぶちまける」アクション（選択 1 個で有効）を登録。ホスト向けに `getScatterApi(services)` を `defineService` で公開。
