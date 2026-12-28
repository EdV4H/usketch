# @edv4h/usketch-plugin-asset-store

## 0.2.19

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0

## 0.2.18

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0

## 0.2.17

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0

## 0.2.16

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0

## 0.2.15

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0

## 0.2.14

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0

## 0.2.13

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0

## 0.2.12

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0

## 0.2.11

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0

## 0.2.10

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0

## 0.2.9

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0

## 0.2.8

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

## 0.2.7

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0

## 0.2.6

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0

## 0.2.5

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0

## 0.2.4

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0

## 0.2.3

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0

## 0.2.2

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0

## 0.2.1

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0

## 0.2.0

### Minor Changes

- e008506: `AssetStore.maxUploadBytes()` を追加。現在の uploader が受け付けられるペイロードの上限（バイト）を返す。既定の uploader（ペイロードを 1 回の Yjs update としてドキュメントへ直接書く）の間は `inlineMaxBytes`（`createAssetStore` / `createAssetStorePlugin` のオプション、既定 4MB）を返し、`setUploader` で差し替えた後は上限なし（`undefined`）を返す。「ドキュメントにどこまで入るか」をストア自身が答えるので、呼び出し側は uploader の種類を知らずにサイズを事前判定できる。

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0

## 0.1.11

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0

## 0.1.10

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0

## 0.1.9

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0

## 0.1.8

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0

## 0.1.7

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0

## 0.1.6

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0

## 0.1.5

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0

## 0.1.4

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0

## 0.1.3

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0

## 0.1.2

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0

## 0.1.1

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0

## 0.1.0

### Minor Changes

- fa98ca4: アセットストアを追加（issue #738、tldraw `TLAssetStore` 相当）。画像などの重い blob を **content-addressed な asset レコード**として共有 `Y.Doc` の `assets` マップに一度だけ保持し、shape は `assetId` 参照のみを持つ。既存 Durable Object が任意 Y.Map を汎用リレー＆永続するため**サーバ改修なし**で全クライアント同期・遅参加/再接続でも再利用できる。
  - 新規 `usketch-plugin-asset-store`: `createAssetStore(doc)`（既定 upload は `asset:<hash>` の content-hash dedup、`resolve`、`setUploader`/`setResolver` で外部アップロード/署名URLに差し替え可能）、`ctx.services` 経由で提供（`getAssetStore(ctx)`）。プラグインが自由に put/resolve できる汎用機構。
  - `usketch-plugin-shape-image`: 取り込んだ画像を asset ストアへ upload し shape は `assetId` 参照に。**複製・同一画像の再取り込みで base64 が重複せず同期も1回**。描画は asset マップを購読して remote 到着時に再描画、AI/認識シリアライズは assetId を解決。既存の inline `src`（data:/URL）は後方互換で従来どおり。
