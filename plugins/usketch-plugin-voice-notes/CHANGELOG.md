# @edv4h/usketch-plugin-voice-notes

## 0.1.32

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-connector-anchor@0.6.1

## 0.1.31

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
- Updated dependencies [82320fe]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-connector-anchor@0.6.0

## 0.1.30

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-connector-anchor@0.5.16

## 0.1.29

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-connector-anchor@0.5.15

## 0.1.28

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-connector-anchor@0.5.14

## 0.1.27

### Patch Changes

- 5dc7d1b: Rotated shapes are now hit, selected, snapped and dropped into where they are drawn. Snapping compares the bounds of each rotated shape's turned outline (moving and target), never snaps a rotation, and skips the resize of a rotated shape. The marquee tests a rotated shape's drawn outline (contain: all corners; intersect: separating-axis). Auto-attach (frames, attachable stickers) and the drop-target highlight treat a rotated container as its turned box, and the highlight is drawn rotated. The frame, counter, timer, board portal, community region, croupier table/seat, voice notes, open slide, community chat and freedraw shapes now hit-test with `withRotation`, and sticky/text start editing on a double-click anywhere on a rotated note. New in `@edv4h/usketch-shared`: `getShapeCorners`, `getShapeWorldAABB`, `rectIntersectsShape`, `shapeBoxContainsPoint`.
- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-connector-anchor@0.5.13

## 0.1.26

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-connector-anchor@0.5.12

## 0.1.25

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-connector-anchor@0.5.11

## 0.1.24

### Patch Changes

- 47b7978: AI 画像・OpenUI の生成物と音声メモのフレームを置く「画面中央」を、各プラグインの手書き計算から shared の `screenCenterWorld` に置き換え。ビューが回転しているときも画面の中央に置かれるようになった。
- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-connector-anchor@0.5.10

## 0.1.23

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-connector-anchor@0.5.9

## 0.1.22

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-connector-anchor@0.5.8

## 0.1.21

### Patch Changes

- b86508c: 層が 3D 表示での見え方を宣言できるようにし、描画距離をコアの状態にしました（3D 標準対応 P2a、#1466）。絵は変わりません。
  
  - **shared**: `Layer.view3d`（`tilt` / `depth` / `screen` / `hidden`、型 `LayerView3d`）と `SelectionForeground.view3d` を追加。`View3dState.drawDistance`、`view3dOverscanPx`、`LayerRenderContext.view3dOverscan` を追加
  - **canvas-engine**: 層の wrapper に `data-view3d` を付け、3D 表示中は背景を奥まで敷く幅（オーバースキャン）を `view3dOverscan` で各層に渡します。カメラの高さが毎フレーム変わっても、この値が変わらなければ層を描き直しません
  - **mode7**: 描画距離をコアの状態に置きます。`view3d` を宣言した層も傾けます（`tiltLayerIds` を渡したときはその一覧のまま）。`hidden` を宣言した層は 3D の間は出しません
  - **bg-grid / elevation**: オーバースキャンを `view3dOverscan` から読みます（`bg-grid:set-overscan` イベントも次のメジャーまで読みます）
  - **各プラグイン**: Mode 7 が既定で傾けていた層に `view3d` を宣言しました（崖・3D Shape・キャラは `depth`）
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
  - @edv4h/usketch-connector-anchor@0.5.7

## 0.1.20

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-connector-anchor@0.5.6

## 0.1.19

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-connector-anchor@0.5.5

## 0.1.18

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-connector-anchor@0.5.4

## 0.1.17

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-connector-anchor@0.5.3

## 0.1.16

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-connector-anchor@0.5.2

## 0.1.15

### Patch Changes

- Updated dependencies [04188f7]
- Updated dependencies [b6f7224]
  - @edv4h/usketch-connector-anchor@0.5.1

## 0.1.14

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [19ec122]
- Updated dependencies [6f3ef3b]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-connector-anchor@0.5.0

## 0.1.13

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-connector-anchor@0.4.9
  - @edv4h/usketch-shared@4.18.0

## 0.1.12

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-connector-anchor@0.4.8

## 0.1.11

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-connector-anchor@0.4.7

## 0.1.10

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-connector-anchor@0.4.6

## 0.1.9

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-connector-anchor@0.4.5

## 0.1.8

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-connector-anchor@0.4.4

## 0.1.7

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-connector-anchor@0.4.3

## 0.1.6

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-connector-anchor@0.4.2

## 0.1.5

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-connector-anchor@0.4.1

## 0.1.4

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-connector-anchor@0.4.0
  - @edv4h/usketch-shared@4.9.0

## 0.1.3

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-connector-anchor@0.3.6

## 0.1.2

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-connector-anchor@0.3.5

## 0.1.1

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-connector-anchor@0.3.4

## 0.1.0

### Minor Changes

- c158b98: 音声メモプラグイン `usketch-plugin-voice-notes` を追加。マイクで話した内容を文字起こしし、AI で要約して**まとめ Frame** を起こす（Notion の AI Meeting Notes に着想）。
  - **モジュラブルな文字起こし**: `Transcriber` インターフェース（差し替え可能）。実装は2つ — ブラウザ Web Speech API（continuous 蓄積、ライブ表示あり）と **サーバ Whisper**（`createWhisperTranscriber`: MediaRecorder→`POST /api/ai/transcribe`→OpenAI Whisper）。Web Speech は音声を Google に送るため `network` エラーで使えない環境が多く、apps/web では **Whisper を既定**に採用（Google 非経由・マイク点滅なし・停止後にまとめて変換）。サーバに公開ルート `POST /api/ai/transcribe`（`registerTranscribeRoute`、既存 `OPENAI_API_KEY` 使用、25MB 上限、board アクセス制御）を追加。
  - **AI 要約**: 蓄積した transcript をサーバの OpenAI 互換プロキシ `/api/ai/openui`（キーはサーバ側）に送り、要点ノード＋関連の構造化 JSON を取得。
  - **まとめ Frame**: 生の文字起こしは `frame.meta.transcript` に保存（source of truth）。可視内容は要点を GeoShape（ラベル付き角丸）＋ connector で配置した「まとめの図」。要約失敗時は markdown で全文フォールバック。生成は 1 undo ステップ、通常のシェイプ同期で全クライアントへ。
  - Control HUD（group "Voice Notes"）: 録音/停止トグル＋選択メモの再要約。録音中/要約中は画面下部にインジケータ。
  - **録音フレーム（`voice-frame` シェイプ）**: キャンバスに配置できるインタラクティブなフレーム。シェイプ上の ▶ 録音開始 / ⏹ 停止で操作し、停止すると**そのフレーム自身の中に**要約図を起こす（生 transcript は自身の meta）。ヘッダから再録音/再要約。録音状態はシェイプに同期され、他参加者にも「録音中」が見える（マイクを持つ本人のみ停止可）。専用の描画ツールで配置。
  - **録音ピン（`voice-pin` ツール／シェイプ）**: pin ツールでキャンバスをクリックすると位置にピンを刺して**即録音開始**。ピンは録音が終わるまで残り、ピンをクリックで停止。停止後にピンの位置へ**まとめのShape（要約図）と文字起こし要約の Markdown** を設置してピンは消える（wevox の pins プラグインの click-to-place 作法を参考）。
  - 全エントリポイント（HUD / フレーム / ピン）は**単一の録音コントローラ（Recorder）**を共有し、マイクは同時に1つだけ。
  - **見た目のカスタマイズ**: `createVoiceNotesPlugin({ appearance })` で pin（サイズ/録音・処理中・エラー色）、frame（塗り/枠/ヘッダ色/既定タイトル）、要約ノード（塗り/枠/フォント）、コネクタ、Markdown の見た目を差し替え可能。未指定は既定値（`resolveAppearance` で1階層マージ）。`VoiceNotesAppearance` を export。
