# @edv4h/usketch-plugin-shape-markdown

## 0.1.35

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3

## 0.1.34

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2

## 0.1.33

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-store@3.16.1

## 0.1.32

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0

## 0.1.31

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-store@3.15.1

## 0.1.30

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

## 0.1.29

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0

## 0.1.28

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-store@3.13.2

## 0.1.27

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-store@3.13.1

## 0.1.26

### Patch Changes

- ca81f12: 画像・Markdown（テキスト / 表）・URL 埋め込みを貼り付け / ドロップしたときの置き場所（画面の中央）を、各プラグインの手書きの座標計算ではなく共通の `screenCenterWorld` で求めるようにした。ビューが回転しているとき（Mode 7 のヨー回転、キャラ追従など）に、貼り付けた図形が画面の中央から外れた位置に置かれていたのが直る。回転していないときの置き場所は変わらない。
- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0

## 0.1.25

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-store@3.12.2

## 0.1.24

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-store@3.12.1

## 0.1.23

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
  - @edv4h/usketch-store@3.12.0

## 0.1.22

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-store@3.11.6

## 0.1.21

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-store@3.11.5

## 0.1.20

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-store@3.11.4

## 0.1.19

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-store@3.11.3

## 0.1.18

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-store@3.11.2

## 0.1.17

### Patch Changes

- af60aea: Markdown 図形をドラッグ・リサイズしている間、ソースが変わっていなければ Markdown のパースと highlight.js を毎フレームやり直さないようにした（表示は変わらない）
- Updated dependencies [ca67108]
  - @edv4h/usketch-store@3.11.1

## 0.1.16

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 0.1.15

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0

## 0.1.14

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-store@3.9.2

## 0.1.13

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-store@3.9.1

## 0.1.12

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0

## 0.1.11

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-store@3.8.1

## 0.1.10

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-store@3.8.0

## 0.1.9

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 0.1.8

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0

## 0.1.7

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-store@3.5.4

## 0.1.6

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-store@3.5.3

## 0.1.5

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-store@3.5.2

## 0.1.4

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-store@3.5.1

## 0.1.3

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-store@3.5.0

## 0.1.2

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-store@3.4.1

## 0.1.1

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-store@3.4.0

## 0.1.0

### Minor Changes

- 92feae7: 新規: Markdown shape プラグイン `usketch-plugin-shape-markdown`（#666）。
  - 新 shape 型 `markdown`（`ShapeData<{ source, isEditing }>` の meta 方式、`renderTarget: "html"`）。
  - 表示は **react-markdown + remark-gfm**（GFM: 見出し / 装飾 / リスト / リンク / 表 / コードブロック / タスクリスト / 引用）。`dangerouslySetInnerHTML` を使わず raw HTML は既定 off なので XSS 安全。
  - **シンタックスハイライト**（rehype-highlight、github 風テーマを内蔵注入、ライト/ダーク追従）。
  - **Mermaid 図**対応（`mermaid`）。mermaid は動的 import で code-split し、`securityLevel: "strict"` で描画。不正構文は生コード＋エラーにフォールバック。
  - 編集は raw Markdown を textarea で直接編集。**編集開始は明示操作**（Control HUD の `Markdown ▸ ✎ Edit source` action。markdown 選択中のみ有効）。blur/Esc/外側クリック/選択解除で確定、undo 対応、空なら削除。表示は内容に応じて高さ自動フィット。
  - **コンテンツ操作は選択中のみ**：未選択時は非操作（クリック/ドラッグで shape 選択/移動）、選択中はリンククリック可＋**Alt+ドラッグでテキスト選択**（プレーンなドラッグは移動のまま）。ダブルクリックで編集に吸われる問題を解消。
  - **ペースト/ドロップ**で markdown shape を自動生成（external-content handler）。表データ（Excel/スプレッドシートの HTML table・TSV/CSV）は **GFM 表**に変換する専用ハンドラ（`order:10`）、それ以外のテキストは catch-all（`order:0`）。=「具体 match が勝ち／無ければ Markdown」という order ベースのルーティング。内部シェイプコピー(`usketch/shapes` JSON)は横取りしない。編集中の textarea へのペーストはネイティブ動作。
  - ツール `markdown-draw`（ショートカット `m`）、LOD 簡易表示、AI serialize、debug fields 対応。

### Patch Changes

- Updated dependencies [8c1df08]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-store@3.3.1
