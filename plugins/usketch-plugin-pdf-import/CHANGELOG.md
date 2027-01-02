# @edv4h/usketch-plugin-pdf-import

## 0.1.24

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3

## 0.1.23

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-canvas-engine@1.8.10
  - @edv4h/usketch-store@3.16.2
  - @edv4h/usketch-plugin-asset-store@0.2.19

## 0.1.22

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-canvas-engine@1.8.9
  - @edv4h/usketch-store@3.16.1
  - @edv4h/usketch-plugin-asset-store@0.2.18

## 0.1.21

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0
  - @edv4h/usketch-canvas-engine@1.8.8
  - @edv4h/usketch-plugin-asset-store@0.2.17

## 0.1.20

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-canvas-engine@1.8.7
  - @edv4h/usketch-store@3.15.1
  - @edv4h/usketch-plugin-asset-store@0.2.16

## 0.1.19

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
  - @edv4h/usketch-store@3.15.0
  - @edv4h/usketch-canvas-engine@1.8.6
  - @edv4h/usketch-plugin-asset-store@0.2.15

## 0.1.18

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0
  - @edv4h/usketch-canvas-engine@1.8.5
  - @edv4h/usketch-plugin-asset-store@0.2.14

## 0.1.17

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-canvas-engine@1.8.4
  - @edv4h/usketch-store@3.13.2
  - @edv4h/usketch-plugin-asset-store@0.2.13

## 0.1.16

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-canvas-engine@1.8.3
  - @edv4h/usketch-store@3.13.1
  - @edv4h/usketch-plugin-asset-store@0.2.12

## 0.1.15

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0
  - @edv4h/usketch-canvas-engine@1.8.2
  - @edv4h/usketch-plugin-asset-store@0.2.11

## 0.1.14

### Patch Changes

- Updated dependencies [ba27be4]
  - @edv4h/usketch-canvas-engine@1.8.1

## 0.1.13

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-canvas-engine@1.8.0
  - @edv4h/usketch-store@3.12.2
  - @edv4h/usketch-plugin-asset-store@0.2.10

## 0.1.12

### Patch Changes

- Updated dependencies [db5c6f9]
- Updated dependencies [db5c6f9]
  - @edv4h/usketch-canvas-engine@1.7.0
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-store@3.12.1
  - @edv4h/usketch-plugin-asset-store@0.2.9

## 0.1.11

### Patch Changes

- Updated dependencies [4a0ff52]
- Updated dependencies [8ff6829]
- Updated dependencies [4a81786]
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
  - @edv4h/usketch-canvas-engine@1.6.0
  - @edv4h/usketch-store@3.12.0
  - @edv4h/usketch-plugin-asset-store@0.2.8

## 0.1.10

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-canvas-engine@1.5.12
  - @edv4h/usketch-store@3.11.6
  - @edv4h/usketch-plugin-asset-store@0.2.7

## 0.1.9

### Patch Changes

- Updated dependencies [735c4b4]
  - @edv4h/usketch-canvas-engine@1.5.11

## 0.1.8

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-canvas-engine@1.5.10
  - @edv4h/usketch-store@3.11.5
  - @edv4h/usketch-plugin-asset-store@0.2.6

## 0.1.7

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-canvas-engine@1.5.9
  - @edv4h/usketch-store@3.11.4
  - @edv4h/usketch-plugin-asset-store@0.2.5

## 0.1.6

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-canvas-engine@1.5.8
  - @edv4h/usketch-store@3.11.3
  - @edv4h/usketch-plugin-asset-store@0.2.4

## 0.1.5

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-canvas-engine@1.5.7
  - @edv4h/usketch-store@3.11.2
  - @edv4h/usketch-plugin-asset-store@0.2.3

## 0.1.4

### Patch Changes

- Updated dependencies [f9702b7]
- Updated dependencies [ca67108]
- Updated dependencies [a5dcd43]
  - @edv4h/usketch-canvas-engine@1.5.6
  - @edv4h/usketch-store@3.11.1

## 0.1.3

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 0.1.2

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0
  - @edv4h/usketch-canvas-engine@1.5.5
  - @edv4h/usketch-plugin-asset-store@0.2.2

## 0.1.1

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-canvas-engine@1.5.4
  - @edv4h/usketch-store@3.9.2
  - @edv4h/usketch-plugin-asset-store@0.2.1

## 0.1.0

### Minor Changes

- 8ebc1a7: PDF のペースト／ドロップで全ページを展開する新プラグインを追加。PDF 本体をアセットストアに 1 件だけ格納し、各ページは `pdf-page` シェイプとして `assetId` + ページ番号で参照する。ページは取り込み時にラスタライズせず、現在のズームに必要な解像度で pdf.js に描き直させるため、拡大しても劣化しない。描画幅は 2 の冪に量子化し、ドキュメントは全ページで共有（参照カウント）、同時描画は 3 件までに制限、描画済みビットマップは LRU で保持する。
  
  ページを複数選択すると、Control HUD から 1 行に並ぶページ数を変えられる（アクション `pdf-import:set-columns` / `pdf-import:square-grid` と、現在の列数をライブ表示する設定 `pdf-import:grid`）。並べ替えは選択範囲の上端と水平中心を固定したまま（グリッドは下方向に伸びる）、ドキュメント順・ページ番号順に整列する。現在の列数はシェイプに保存せずページの位置から読み取るため、手で動かした後や同期後でも素直な値になる。操作ロジックは `BoardStore` を受け取る純関数（`createSetPdfColumnsCommand` / `getSelectedPdfColumns`）として公開し、ホスト向けには `defineService` のサービス `getPdfImportApi(ctx.services)`（`getSelectedColumns` / `setSelectedColumns` / `resetSelectedToSquareGrid`）として提供する。HUD の列数入力は打鍵ごとではなく入力が止まってから 1 回だけ並べ替える。
  
  pdf.js のワーカーはホストが自前で配信し `workerSrc` で渡す（必須。CDN へのフォールバックはしない）。PDF は開けることとページサイズを確認してからアセットストアへアップロードする。サイズ上限は `maxSizeMB`（既定 50MB）と、アセットストアの `maxUploadBytes()`（既定の uploader のままなら 4MB）の小さい方。描画バッファは面積で上限をかける（`maxRenderPixels`、既定 800 万 px）。
  
  グリッドが画面に収まらない場合はズームアウトして全体を表示する。取り込みも並べ替えも 1 操作 1 コマンドなので undo で戻せる（複数の PDF を一度に取り込んでも undo 1 回）。混在ペイロードの非 PDF ファイルは先に再ディスパッチして既存ハンドラに委譲し、PDF はそれらの右隣に並べる。

### Patch Changes

- Updated dependencies [e008506]
- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-plugin-asset-store@0.2.0
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-canvas-engine@1.5.3
  - @edv4h/usketch-store@3.9.1
