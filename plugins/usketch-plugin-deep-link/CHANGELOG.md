# @edv4h/usketch-plugin-deep-link

## 0.3.3

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3

## 0.3.2

### Patch Changes

- Updated dependencies [8ddb6c1]
- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-core@3.0.0
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2

## 0.3.1

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-core@2.9.3
  - @edv4h/usketch-store@3.16.1

## 0.3.0

### Minor Changes

- 2773503: 画面の中心で合わせる表示位置のリンク `?cx&cy&zoom` を足した。`captureView(store)` で今の表示（画面の中心の world 座標 + zoom、回転対応）を取り、`encodeDeepLink(search, { view })` で URL に載せる。開いた側は画面サイズや回転が違っても、その world 座標を画面の中心に置く。キャンバスがウィンドウ全体でないホストは `createDeepLinkPlugin({ getViewportSize })` で大きさを渡す。`?x&y&zoom` はそのまま使え、両方あれば `?x&y` を優先する。

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0
  - @edv4h/usketch-core@2.9.2

## 0.2.28

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-core@2.9.1
  - @edv4h/usketch-store@3.15.1

## 0.2.27

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-core@2.9.0
  - @edv4h/usketch-store@3.15.0

## 0.2.26

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0
  - @edv4h/usketch-core@2.8.1

## 0.2.25

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-core@2.8.0
  - @edv4h/usketch-store@3.13.2

## 0.2.24

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-core@2.7.0
  - @edv4h/usketch-store@3.13.1

## 0.2.23

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0
  - @edv4h/usketch-core@2.6.3

## 0.2.22

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-core@2.6.2
  - @edv4h/usketch-store@3.12.2

## 0.2.21

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-core@2.6.1
  - @edv4h/usketch-store@3.12.1

## 0.2.20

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
  - @edv4h/usketch-core@2.6.0
  - @edv4h/usketch-store@3.12.0

## 0.2.19

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [5adf284]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-core@2.5.0
  - @edv4h/usketch-store@3.11.6

## 0.2.18

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-core@2.4.13
  - @edv4h/usketch-store@3.11.5

## 0.2.17

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-core@2.4.12
  - @edv4h/usketch-store@3.11.4

## 0.2.16

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-core@2.4.11
  - @edv4h/usketch-store@3.11.3

## 0.2.15

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-core@2.4.10
  - @edv4h/usketch-store@3.11.2

## 0.2.14

### Patch Changes

- Updated dependencies [ca67108]
  - @edv4h/usketch-store@3.11.1

## 0.2.13

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 0.2.12

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0
  - @edv4h/usketch-core@2.4.9

## 0.2.11

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-core@2.4.8
  - @edv4h/usketch-store@3.9.2

## 0.2.10

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-core@2.4.7
  - @edv4h/usketch-store@3.9.1

## 0.2.9

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0
  - @edv4h/usketch-core@2.4.6

## 0.2.8

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-core@2.4.5
  - @edv4h/usketch-store@3.8.1

## 0.2.7

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-store@3.8.0
  - @edv4h/usketch-core@2.4.4

## 0.2.6

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 0.2.5

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0
  - @edv4h/usketch-core@2.4.3

## 0.2.4

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-core@2.4.2
  - @edv4h/usketch-store@3.5.4

## 0.2.3

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-core@2.4.1
  - @edv4h/usketch-store@3.5.3

## 0.2.2

### Patch Changes

- 316ac35: deep-link: URL にカメラが含まれるとき `viewport:claimed`（source: "deep-link", priority: 100）を
  emit するように。他のカメラ系プラグイン（start-position 等）が疎結合に「ディープリンクが優先」を
  判断できる。挙動の追加のみで、既存の復元動作は不変。

## 0.2.1

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-core@2.4.0
  - @edv4h/usketch-store@3.5.2

## 0.2.0

### Minor Changes

- a6b9a5d: URLで選択shape・表示位置を共有できるディープリンク機能を追加（Figmaの `?node-id` 相当）
  - 新規プラグイン `usketch-plugin-deep-link`: `?shape=<id,...>` で選択をライブ同期（`history.replaceState`）、読込時に選択＋自動フレーミング。CRDT未同期のshapeは出現までリトライ。
  - `?x&y&zoom` で厳密なカメラ位置を復元（自動フレーミングより優先）。
  - 共有ダイアログに「この表示へのリンクをコピー」を追加（現在の選択＋pan/zoomを含むURLを生成）。
