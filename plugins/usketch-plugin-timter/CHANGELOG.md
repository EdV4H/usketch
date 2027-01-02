# @edv4h/usketch-plugin-timter

## 0.3.37

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3
  - @edv4h/usketch-sync@1.8.2

## 0.3.36

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2
  - @edv4h/usketch-sync@1.8.2

## 0.3.35

### Patch Changes

- f3c5103: perf(timter): タイマー以外の図形が変わったときは、Controls のタイマー一覧を作り直さない（全図形の走査をしない）。これまでは図形を 1 つ動かすたびに全図形を配列にコピーしてタイマーを探していた。タイマーの追加・削除・変更（他の図形がタイマーになる／タイマーでなくなる場合も含む）では今までどおり作り直す。

## 0.3.34

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-store@3.16.1
  - @edv4h/usketch-sync@1.8.1

## 0.3.33

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0
  - @edv4h/usketch-sync@1.8.0

## 0.3.32

### Patch Changes

- Updated dependencies [1b665c3]
- Updated dependencies [bf7d536]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-sync@1.7.0
  - @edv4h/usketch-store@3.15.1

## 0.3.31

### Patch Changes

- 56a137e: 読み取り専用のページ（見るだけの人）を足した。
  
  - `BoardStore` に `isReadOnly` / `setReadOnly` / `applyExternal`（任意）。読み取り専用のあいだ、閲覧者自身の Shape の追加・変更・削除は止まり、同期で届く他の人の変更と保存したものの読み込みだけが `applyExternal(store, fn)` で通る。読むときは `isReadOnly(store)`。
  - `createApp` は `page.edit` が無いと読み取り専用で開き、権限が変わったら追う（`readOnly: true` で権限に関係なく読み取り専用にもできる。そのとき `app.permissions` も `page.edit` を不可と答える）。
  - `ToolDefinition.readOnlySafe`: 読み取り専用のページでも使えるツール（select・pan・laser・spotlight・reactions・effect-ripple・spatial-chat）。それ以外のツールには切り替わらず、HUD のツール欄にも出ない（`isToolUsable(store, tool)`）。
  - 選択ツールは読み取り専用では選ぶだけ（移動・リサイズ・回転・他のプラグインのハンドルを出さない）。
  - 同期（sync-localstorage-yjs / sync-ywebsocket）は doc からストアへ入れるときに `applyExternal` を使う。
  - ページを変える HUD の操作に `requires: "page.edit"` を付けた（図形・カード・卓・タイマー・グループ・標高など）。見るだけの人には出ない。
- Updated dependencies [61ee9e6]
- Updated dependencies [92170c5]
- Updated dependencies [c948cc4]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-sync@1.6.0
  - @edv4h/usketch-store@3.15.0

## 0.3.30

### Patch Changes

- 5dc7d1b: Rotated shapes are now hit, selected, snapped and dropped into where they are drawn. Snapping compares the bounds of each rotated shape's turned outline (moving and target), never snaps a rotation, and skips the resize of a rotated shape. The marquee tests a rotated shape's drawn outline (contain: all corners; intersect: separating-axis). Auto-attach (frames, attachable stickers) and the drop-target highlight treat a rotated container as its turned box, and the highlight is drawn rotated. The frame, counter, timer, board portal, community region, croupier table/seat, voice notes, open slide, community chat and freedraw shapes now hit-test with `withRotation`, and sticky/text start editing on a double-click anywhere on a rotated note. New in `@edv4h/usketch-shared`: `getShapeCorners`, `getShapeWorldAABB`, `rectIntersectsShape`, `shapeBoxContainsPoint`.
- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0

## 0.3.29

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-store@3.13.2

## 0.3.28

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-store@3.13.1

## 0.3.27

### Patch Changes

- 0c54787: タイマー・投票・Croupier テーブルをアクションで置くときの「画面中央」を shared の `screenCenterWorld` で求めるようにした。ビューが回転しているときも画面の中央に置かれる。
- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0

## 0.3.26

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-store@3.12.2

## 0.3.25

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-store@3.12.1

## 0.3.24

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
- Updated dependencies [572a76b]
- Updated dependencies [3c434bc]
- Updated dependencies [4846cdc]
- Updated dependencies [7b1ec3c]
- Updated dependencies [cf04198]
- Updated dependencies [5916c16]
- Updated dependencies [b41ea96]
- Updated dependencies [d0635ab]
  - @edv4h/usketch-shared@4.25.0
  - @edv4h/usketch-sync@1.5.0
  - @edv4h/usketch-store@3.12.0

## 0.3.23

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [eb20881]
- Updated dependencies [fff9073]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-sync@1.4.0
  - @edv4h/usketch-store@3.11.6

## 0.3.22

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-store@3.11.5

## 0.3.21

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-store@3.11.4

## 0.3.20

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-store@3.11.3

## 0.3.19

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-store@3.11.2

## 0.3.18

### Patch Changes

- Updated dependencies [ca67108]
  - @edv4h/usketch-store@3.11.1

## 0.3.17

### Patch Changes

- 6bec950: タイマーごとの Controls アクションを、パン・ズーム・選択・他の図形のドラッグのたびに登録し直さないようにした。図形が変わっていないストア通知は無視し、表示ラベル（並び・状態・表示秒）が変わったときだけ登録し直す。
- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 0.3.16

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0

## 0.3.15

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-store@3.9.2

## 0.3.14

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-store@3.9.1

## 0.3.13

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0

## 0.3.12

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-store@3.8.1

## 0.3.11

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-store@3.8.0

## 0.3.10

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 0.3.9

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0

## 0.3.8

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-store@3.5.4

## 0.3.7

### Patch Changes

- Updated dependencies [06f3ef8]
  - @edv4h/usketch-sync@1.3.0

## 0.3.6

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-store@3.5.3

## 0.3.5

### Patch Changes

- Updated dependencies [6a1e9b9]
  - @edv4h/usketch-sync@1.2.0

## 0.3.4

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-store@3.5.2

## 0.3.3

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-store@3.5.1

## 0.3.2

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-store@3.5.0

## 0.3.1

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-store@3.4.1

## 0.3.0

### Minor Changes

- 68b8c53: `createTimterPlugin` にサイズと duration 下限のオプションを追加（#784 / #781）。
  - **`minSize` / `defaultSize`（#784）**: timer shape の最小サイズ（既定 120×90）と新規作成サイズ（既定 160×120）をホストから指定可能に。`renderShape` でカスタム UI を置く際、コントロールが折り返さない最小幅を確保できる。ハードコードだった `minSize`・resize クランプ・`createDefault`・draw ツールの既定サイズ/オフセットが全てオプション連動に。
  - **`minDurationMs`（#781）**: countdown の duration 下限（既定 60_000ms）。`1_000` 等にすると 1 分未満（0:30 など秒単位）を許可。`adjust` のクランプが `Math.max(60_000, …)` からこの値基準に変更。
  - **`set-duration` アクション追加（#781）**: `TimerShapeActions.setDuration(ms)` で絶対値の duration を設定可能（`minDurationMs` にクランプ）。ホストの「分:秒」入力から 0:01〜 を直接設定できる。
  - `makeTimerShape` に `size` 引数を追加。

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-store@3.4.0

## 0.2.0

### Minor Changes

- 61d775c: timer shape の見た目をホスト側でカスタマイズ可能に（issue #754）。
  - **`renderShape` render-prop（案A）**: `TimterPluginOptions.renderShape` で timer shape の描画をホスト側から完全に差し替え可能に。プラグインが self-tick / `serverNow` / `actions`（`toggle` / `reset` / `switchType` / `adjust(deltaMs)`）を注入するため、ホストは見た目だけ書けばよい。未指定時は内蔵の `defaultRenderTimerShape`（これも export、ラップして拡張可能）を使用。
  - **timer kind 拡張の公開 register API**: `registerTimerKind` / `getTimerKind` / `resolveTimerKind` / `timerTypes` と `TimerKind` 型を公開。`TIMER_KINDS` を registry 化し `TimerType` を任意 kind 許容に緩和したため、ホストが `pomodoro` 等の独自 kind を追加できる（`switch-type` は登録済み全 kind をサイクル）。
  - **堅牢性**: 同期された shape が未登録の `timerType`（旧ドキュメント/別クライアントのリモート更新）を持っても、`resolveTimerKind` の inert フォールバックにより render / LOD / Controls rebuild がクラッシュしない。

  後方互換: 既存の `{ serverClock, userId }` 呼び出しは無変更で動作。

## 0.1.0

### Minor Changes

- 4148a9c: 共有タイマープラグイン `usketch-plugin-timter` を追加（issue #737）。**複数タイマー**を同時に持て、**タイプ**（countdown / stopwatch）を最初から扱える拡張可能設計（`TIMER_KINDS` に足せば新タイプ追加）。タイマーは**単一の実体＝`timer` シェイプ**（配置・移動・リサイズ・選択・undo 可能）で、通常のシェイプ同期に乗って全ユーザーへ同期＋永続化（サーバの同期処理は改修不要、遅参加/リロードでも即再現）。Debug HUD の Controls（group "Timter"）から追加・一覧・各操作（開始/一時停止/リセット/削除）・全削除ができ、キャンバスのツールで置いたタイマーも Controls に出る（同一リストを共有）。

  時刻同期のため `@edv4h/usketch-sync` に `createServerClock`（Cristian's algorithm でサーバ時計オフセットを推定、最小 RTT サンプル採用）を追加。タイマーは終了/開始時刻を**サーバ時計基準**で保存するため、端末の時計ずれに影響されず全員の表示が一致する。solo/オフラインは offset=0 のローカル時計に自動フォールバック。固有 UI は持たず、全操作を `ctx.actions.register` で公開して Debug HUD の Controls（group "Timter"）に統合（追加/全削除＋各タイマーの開始・一時停止/リセット/削除、実行中は1秒ごとにラベル更新）。

### Patch Changes

- Updated dependencies [8c1df08]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
- Updated dependencies [4148a9c]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-sync@1.1.0
  - @edv4h/usketch-store@3.3.1
