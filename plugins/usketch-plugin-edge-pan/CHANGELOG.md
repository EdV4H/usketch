# @edv4h/usketch-plugin-edge-pan

## 0.2.23

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0

## 0.2.22

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0

## 0.2.21

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0

## 0.2.20

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0

## 0.2.19

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0

## 0.2.18

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0

## 0.2.17

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0

## 0.2.16

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0

## 0.2.15

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0

## 0.2.14

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0

## 0.2.13

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0

## 0.2.12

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

## 0.2.11

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0

## 0.2.10

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0

## 0.2.9

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0

## 0.2.8

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0

## 0.2.7

### Patch Changes

- 1e73440: While a shape is being dragged, edge-pan no longer looks up the canvas element and reads its size (`querySelectorAll` + `getBoundingClientRect`) on every animation frame; the size is measured once per drag and re-measured on window resize. No visible change.
- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0

## 0.2.6

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0

## 0.2.5

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0

## 0.2.4

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0

## 0.2.3

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0

## 0.2.2

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0

## 0.2.1

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0

## 0.2.0

### Minor Changes

- 113e36d: feat(edge-pan): Shape ドラッグ中に端へ寄せると画角が自動スライドするプラグインを追加
  - 新規プラグイン `@edv4h/usketch-plugin-edge-pan`（tldraw の edge scrolling 相当）。Shape を掴んで
    画角の端の帯へ寄せると、`BoardStore.panBy` で毎フレーム画角をその方向へパン。速度は帯の奥ほど速い。
  - 掴んでいる Shape はカーソル下に留まる: パンした分だけドラッグ中の Shape（root＋子孫）を
    ワールド空間で直接移動（移動量 = 実パン量 ÷ zoom）。移動は transient（コマンド化しない）ので
    Undo を汚さず、drop 時に select ツールが最終位置を 1 コマンドとして確定する。
  - Snap 併用対応: snap は `store.updateShape` をモンキーパッチしてガイドへスナップするため、追従移動が
    貼り付いて止まってしまう。edge-pan は setup 時に掴んだパッチ前の生 `updateShape` で追従してこれを
    回避する（要: edge-pan を snap より先に登録）。
  - 挙動はすべてホストが `EdgePanOptions` で設定可能（`enabled` / `edgeSize` / `maxSpeed` / `axes` /
    `curve`）。数値・真偽・enum は getter（`() => value`）でライブ変更も可。加えて共有 HUD に設定を登録し、
    end-user が上書きできる（HUD 上書きが options より優先）。
  - パンは viewport constraint を通るため、スクロール制限のある盤面ではその範囲内でのみスライドする。
