# @edv4h/usketch-canvas-engine

## 1.8.10

### Patch Changes

- Updated dependencies [8ddb6c1]
- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-core@3.0.0
  - @edv4h/usketch-shared@4.36.0

## 1.8.9

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-core@2.9.3

## 1.8.8

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-core@2.9.2

## 1.8.7

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-core@2.9.1

## 1.8.6

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-core@2.9.0

## 1.8.5

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-core@2.8.1

## 1.8.4

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-core@2.8.0

## 1.8.3

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-core@2.7.0

## 1.8.2

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-core@2.6.3

## 1.8.1

### Patch Changes

- ba27be4: 3D 表示で選択枠を描くとき、選択している図形ごとにボード全体を走査して 3D で描く図形を選び直していたのをやめ、同じタスク内（図形・ビューポート・3D 状態・ステージ・描画モードが同じで地形も変わっていない間）は 1 回の走査結果を使い回すようにした。300 個選択・1000 図形で 1 レンダーあたり約 12.2ms → 約 0.3ms。見た目の変化なし。

## 1.8.0

### Minor Changes

- ee82044: CSS 3D 表示で、丘の陰にある Shape を地形で隠すようにしました（#1304）。これまで Shape は DOM なので WebGL の地形より常に手前に描かれ、丘の向こうでも透けて見えていました。elevation が Shape の上に「カバー」の canvas を重ね、地形が Shape より目に近い画素だけ地形を描き直します。斜面に寝ている Shape は足元の地面に食われないようにしています。
  
  - shared: `view3dShapeFacesIn`（3D 表示で各 Shape が描かれている面）と `View3dPickApi.facesInView`
  - canvas-engine: Canvas が `facesInView` を提供
  - elevation: 表示設定 `coverShapes`（既定オン、HUD「標高の表示」の「3D で丘の陰の Shape を隠す」で切り替え）とプラグインオプション `coverShapes` / `coverOrder`（既定 52）。GPU 3D レンダラーは深度で前後を付けるので使いません
- 98df25b: 3D 表示の選択枠で、地形に隠れた部分を薄い点線で描くようにしました（#1304）。丘の向こうの Shape を選んでも、枠が地形を突き抜けて見えなくなります。輪郭を地形で切り分ける `quadOutlineRuns` と、`view3dPickService` の `outlineRunsOf` を追加しました。
  
  隠れた部分の見せ方は選択ツールの `occludedOutline` オプションで選べます。`"dashed"`（既定）は薄い点線、`"hidden"` は描きません。実行中は `select:configure` イベントに `{ occludedOutline }` を渡して切り替えられます。
- e2d6d5e: 3D 表示で選択枠が地面の高さ 0 に描かれ、丘の上の Shape・箱の天面・浮いた Shape・立った看板とずれていたのを直しました（#1304）。選択ツールは 3D の間、各 Shape が実際に描かれている面の輪郭を傾かない層に重ねて描き、平面用の枠とハンドルは隠します。`shapeView3dQuad` / `projectQuad3d` と、`view3dPickService` の `outlineOf` を追加しました。

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-core@2.6.2

## 1.7.0

### Minor Changes

- db5c6f9: ボードが 3D で見えている間、ポインターの `worldPoint` が見た目どおりの点（立った Shape の面、平らな Shape、地面）になりました（3D 標準対応 P7、#1304）。ドラッグは押した高さを保つので、掴んだ点がポインターについてきます。平面のときは今までどおりです。`view3dPickService` を提供します。

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-core@2.6.1

## 1.6.0

### Minor Changes

- b86508c: 層が 3D 表示での見え方を宣言できるようにし、描画距離をコアの状態にしました（3D 標準対応 P2a、#1466）。絵は変わりません。
  
  - **shared**: `Layer.view3d`（`tilt` / `depth` / `screen` / `hidden`、型 `LayerView3d`）と `SelectionForeground.view3d` を追加。`View3dState.drawDistance`、`view3dOverscanPx`、`LayerRenderContext.view3dOverscan` を追加
  - **canvas-engine**: 層の wrapper に `data-view3d` を付け、3D 表示中は背景を奥まで敷く幅（オーバースキャン）を `view3dOverscan` で各層に渡します。カメラの高さが毎フレーム変わっても、この値が変わらなければ層を描き直しません
  - **mode7**: 描画距離をコアの状態に置きます。`view3d` を宣言した層も傾けます（`tiltLayerIds` を渡したときはその一覧のまま）。`hidden` を宣言した層は 3D の間は出しません
  - **bg-grid / elevation**: オーバースキャンを `view3dOverscan` から読みます（`bg-grid:set-overscan` イベントも次のメジャーまで読みます）
  - **各プラグイン**: Mode 7 が既定で傾けていた層に `view3d` を宣言しました（崖・3D Shape・キャラは `depth`）

### Patch Changes

- 4a81786: Safari のピンチズームが指の開き具合より大きくズームしていたのを直す。ホイール・ジェスチャのリスナーを viewport が変わるたびに付け直していたため、ジェスチャの途中で前回の `scale` の記録が 1 に戻り、累積値の `scale` がそのまま掛かっていた（1.1 → 1.2 → 1.3 で 1.3 倍のはずが 1.716 倍）。リスナーは viewport を発火時に store から読むようにし、パン・ズームのたびに付け直さない。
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

## 1.5.12

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [5adf284]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-core@2.5.0

## 1.5.11

### Patch Changes

- 735c4b4: レイヤー枠と Canvas を `overflow: clip` にし、編集欄へのフォーカスでレイヤーがスクロールして図形の表示と当たり判定がずれる不具合を直す

## 1.5.10

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-core@2.4.13

## 1.5.9

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-core@2.4.12

## 1.5.8

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-core@2.4.11

## 1.5.7

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-core@2.4.10

## 1.5.6

### Patch Changes

- f9702b7: perf(canvas-engine): 描画対象から隠れた図形を除くフィルタで、何も除外しないときは図形 Map をコピーせずそのまま使うようにした。親を持たない図形は hidden キャッシュも使わない。ドラッグ中の 1 フレームあたりの処理が 5,000 図形で約 550µs → 約 25µs になる。
- ca67108: perf: 図形のドラッグ中に、ボード全体を z 順で並べ直さない。`getShapesSorted()` は zIndex を変えない更新では並びをそのまま使い、更新された図形だけを差し替える。Canvas の描画リストも自前で並べ直さず、ストアの並びを使う。
- a5dcd43: perf(canvas-engine): TransientLayer で 1 つの transient を emit / dismiss したときに、変わっていない他の transient（リモートカーソル・アバターなど）を描き直さない

## 1.5.5

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-core@2.4.9

## 1.5.4

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-core@2.4.8

## 1.5.3

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-core@2.4.7

## 1.5.2

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-core@2.4.6

## 1.5.1

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-core@2.4.5

## 1.5.0

### Minor Changes

- fa69bfb: Camera rotation in the Core viewport. `Viewport` gains an optional `rotation`
  (degrees, clockwise-positive) applied about the screen origin:
  `screen = R(rotation) · (zoom · world) + (x, y)`. When it is unset or `0` every
  transform reduces exactly to the previous translate+scale, so existing viewports,
  plugins and CSS output are unchanged.
  - shared: rotation-aware `worldToScreen` / `screenToWorld`, plus
    `viewportAnchoredAt`, `screenRectToWorldBounds`, `viewportTransformStyle`,
    `viewportRotation`, `wrapDeg` and `shortestAngleDelta`. `centerOnWorld` /
    `zoomToLevel` / `screenCenterWorld` keep the current rotation.
  - canvas-engine: layers render through the rotation-aware transform, and
    `viewportBounds` becomes the world AABB of the (possibly rotated) screen.
  - store: new `rotateTo(deg, center, opts?)` (keeps the world point under `center`
    fixed, instant by default); `zoomTo` / `fitToBounds` preserve the rotation;
    `animateViewportTo` turns the short way round; a zero rotation is normalized
    away. `clampViewportToBounds` passes rotated viewports through unchanged.

  Note: overlays that hand-roll `(p - vp.x) / zoom` math are still unrotated, so
  they are only correct while `rotation` is `0`.

- f4b7387: Keep overlays aligned under camera rotation.
  - shared / canvas-engine: new `Layer.worldOverlay` for fixed layers that draw
    world-anchored things in screen px. Under rotation the canvas turns such a layer
    with the world (about the world origin on screen) and renders it with an
    unrotated viewport, so existing `zoom·w + (x, y)` math stays correct unchanged.
    Helpers: `unrotatedViewport`, `screenToOverlay`, `overlayFrameStyle`. The
    selection foreground is a world overlay by default
    (`SelectionForeground.worldOverlay`).
  - tool-helpers: resize/rotation handle hit tests compare in the same overlay frame,
    so handles can be grabbed where they're drawn.
  - bg-grid: the grid turns with the camera (a diagonal-sized square rotated about
    the screen center, phased onto world multiples).
  - snap, presence-activity, tool-vim, shape-freedraw, shape-connector,
    sync-ywebsocket, comments, shape-frame: their board-anchored overlays opt into
    `worldOverlay`; snap's visible-candidate area is rotation-aware.

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-core@2.4.4

## 1.4.1

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-core@2.4.3

## 1.4.0

### Minor Changes

- 102a284: canvas-engine: タッチ（マルチポインタ）ジェスチャ対応 (#1004)。

  `Canvas` が 2 本指を `pointerId` で追跡し、**ピンチ＝ズーム / 2 本指ドラッグ＝パン**を `store.zoomTo`（中点中心・距離比）/ `store.panBy`（中点移動）で viewport に反映（wheel と同じ経路・クランプ共有）。ジェスチャ中はツールへの配送を抑止し、全指が離れるまで再開しない。単一タッチは「移動 or タップ確定まで pending」にして 2 本目の指が来ても描画/選択が誤発火しない。Safari の `gesturestart`/`gesturechange` は握り潰しから**ズーム変換**へ置換（ブラウザ標準ズームの抑止は維持）。
  - **`CanvasPointerEvent`** に `pointerId?` / `pointerType?` を追加（optional・後方互換）。ツールがタッチ/ペン/マウスを区別可能に。
  - **`Canvas`** に `touchGestures?: boolean` prop（既定 `true`）。マウス/ペン/wheel の既存挙動は不変（touch のみ新経路）。ジェスチャ中は `canvas:gesture` イベントを emit。
  - ジェスチャ計算 `gestureStep` / `pointerDistance` / `pointerMidpoint` を純関数として公開・ユニットテスト。

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-core@2.4.2

## 1.3.5

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-core@2.4.1

## 1.3.4

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-core@2.4.0

## 1.3.3

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-core@2.3.2

## 1.3.2

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-core@2.3.1

## 1.3.1

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-core@2.3.0

## 1.3.0

### Minor Changes

- 759e7be: シェイプの **表示/非表示 (`hidden`) と ロック (`locked`)** をコアのシェイプ・プリミティブとして追加（Figma レイヤーパネル相当の基盤ロジック。パネル UI は含まない）。
  - `ShapeData` に `hidden?` / `locked?` を追加。`hidden` は描画・当たり判定・選択・変形の対象外、`locked` は描画はされるが選択・移動・リサイズ・回転・削除の対象外。いずれも**祖先へカスケード**（グループ/フレームを隠す/ロックすると子孫も実効的にそうなる）。
  - 述語ヘルパー: `isShapeHidden`/`isShapeLocked`（自フラグ, `@edv4h/usketch-shared`）、`isEffectivelyHidden`/`isEffectivelyLocked`（祖先解決, `@edv4h/usketch-store`）。
  - コマンド: `createSetHiddenCommand`/`createSetLockedCommand`（id 指定・undo/Yjs 同期対応。ロック中シェイプは canvas 上で選べないため id で切替）。
  - エンジンが尊重: 描画（全レンダラ経路）で hidden を除外、ヒットテスト・矩形選択・リサイズ/回転ハンドル・全選択・削除で hidden+locked を除外。AI シリアライズにも反映。

- 4764580: **画角外シェイプの LOD 表示（per-shape viewport LOD）** を追加。カメラ画角の外にあるシェイプを簡略（LOD）描画してパフォーマンスを改善する。
  - `LayerRenderContext` に `viewportBounds`（world 座標の可視領域）を追加。`canvas-engine` が `ResizeObserver` で計測した canvas サイズと viewport から算出し全レイヤーへ供給（GPU/minimap/カリングでも再利用可）。
  - `@edv4h/usketch-shared` に純ヘルパー `getShapeAABB` / `rectsIntersect` / `scaleRectAboutCenter` / `isShapeOutsideViewport` を追加。
  - `dom-renderer` の per-shape LOD 判定を「グローバル LOD（zoom/count/fps）**OR** 画角外」に拡張。画角外は既存の `simplifiedComponent ?? LodFallback` で簡略描画。
  - `createDomRendererPlugin({ viewportLod })` で設定可能（既定 ON）。`viewportLod.ratio` = 本描画とする画角の割合（**既定 1.2**＝120% でポップイン緩衝、1.0=画角ちょうど、0.5=中央50%のみ本描画）。`false` で無効化。
  - **実行中に調整可能**: `SET_VIEWPORT_LOD_EVENT`（`renderer:set-viewport-lod`, `{ enabled?, ratio? }`）を emit すると即座に反映（`layers:changed` で再描画）。web アプリは Control HUD（バッククォートで開くパネル）の「表示」グループに ON/OFF トグルと本描画範囲(%)の入力を追加し、値を localStorage に永続化。
  - LOD は描画のみ。シェイプ data は不変で、画角外でも全件が snapshot/同期に残る。

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-core@2.2.0

## 1.2.1

### Patch Changes

- Updated dependencies [8c1df08]
- Updated dependencies [51216e7]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-core@2.1.0

## 1.2.0

### Minor Changes

- a7b3e78: hover 中の shape を選択インジケータ層から参照できるようにした（#664）。selection と同じ仕組みで、カスタム `SelectionForeground` が shape 種別ごとに hover インジケータを差し替えられる。
  - `LayerRenderContext.hoveredShapeId: string | null` を追加（`selection` の hover 版）。
  - `BoardStore` に `getHoveredShapeId()` / `setHoveredShapeId()` を追加（UI シグナルとして store が単一の真実源で保持。`subscribe` で購読可能）。
  - `usketch-plugin-tool-select` は hover をプラグイン内部の module state ではなく store に書き込むようにし（`hover-state.ts` を撤去）、canvas-engine が `LayerRenderContext` に載せる。hover を追跡しないツールでは `null`。
  - hover 変更は主 subscribe チャネルに載るが、`useSyncExternalStore` のセレクタ等価判定により selection/shapes の購読者は再描画されない。

### Patch Changes

- Updated dependencies [a7b3e78]
  - @edv4h/usketch-shared@4.4.0
  - @edv4h/usketch-core@2.0.5

## 1.1.5

### Patch Changes

- Updated dependencies [05b6e0b]
  - @edv4h/usketch-shared@4.3.0
  - @edv4h/usketch-core@2.0.4

## 1.1.4

### Patch Changes

- Updated dependencies [8d341b3]
  - @edv4h/usketch-shared@4.2.0
  - @edv4h/usketch-core@2.0.3

## 1.1.3

### Patch Changes

- Updated dependencies [3e53816]
  - @edv4h/usketch-shared@4.1.0
  - @edv4h/usketch-core@2.0.2

## 1.1.2

### Patch Changes

- Updated dependencies [fa92cf8]
- Updated dependencies [ad8e01d]
  - @edv4h/usketch-shared@4.0.0
  - @edv4h/usketch-core@2.0.1

## 1.1.1

### Patch Changes

- Updated dependencies [ee6fc3e]
  - @edv4h/usketch-shared@3.0.0
  - @edv4h/usketch-core@2.0.0

## 1.1.0

### Minor Changes

- 899b4b2: External Content Handler プラグイン API を追加 (#578)。
  - `ctx.externalContent.register({ id, kind, match, handle, order })` を新設 (`kind: "file" | "url" | "text"`)。
  - 解決ルール: kind フィルタ → match true のうち `order` 最大 1 件のみ実行。同値 last-wins。selection-foreground と同じ意味論。
  - canvas-engine が drop / paste の `DataTransfer` / `ClipboardEvent` を `ExternalContent` に正規化。document scope の paste listener を内部で張る (INPUT/TEXTAREA/contentEditable はスキップ)。
  - 既存 `canvas:drop` event は後方互換のため残置 (新コードは `ctx.externalContent` を推奨)。
  - `usketch-plugin-shape-image` が「画像 file → image shape」の default を `order: 0` で自己登録。
  - `usketch-plugin-ai-image` は drop / paste path を撤去。`image:upload` 経由のファイルピッカーは維持。

  詳細は `guides/external-content` (en/ja) を参照。

- 3238756: Selection foreground (selection UI) を外部から差し替え可能にする API を追加 (#577)。
  - `createApp({ selectionForeground: { render } })` ホスト向けオプション (priority 100 で登録)。
  - `ctx.ui.registerSelectionForeground({ id, priority, render })` プラグイン向け registrar。
  - 解決ルール: priority 数値大が勝ち、同値なら last-wins。
  - `usketch-plugin-tool-select` は priority 0 のデフォルトとして自己登録 (`id: "tool-select-default"`)。挙動・互換性は維持。
  - canvas-engine は active エントリを内部 layer `__selection-foreground` として動的にマウント。

  詳細は `guides/selection-foreground` (en/ja) を参照。

### Patch Changes

- Updated dependencies [5766fa8]
- Updated dependencies [899b4b2]
- Updated dependencies [3238756]
- Updated dependencies [2f4f755]
- Updated dependencies [9b64581]
- Updated dependencies [dcc2c10]
  - @edv4h/usketch-shared@2.0.0
  - @edv4h/usketch-core@1.1.0

## 1.0.0

### Major Changes

- 🎉 Initial stable release — v1.0.0

  uSketch v2 の最初の安定版リリース。MVP 完了基準をすべて満たした状態で公開する。

  ## Highlights
  - **Realtime collaboration** — Cloudflare Durable Objects + Yjs + WebSocket awareness
  - **Offline-first** — y-indexeddb によるローカル永続化、再接続時の自動同期
  - **Pluggable architecture** — 60+ の plugin（shape / tool / sync / AI / presence / export 等）
  - **Presentation mode** — Frame ベースのスライド、edit/present の 2 モード
  - **Export** — PNG / SVG / JSON（Satori + Canvas）
  - **Link sharing & access control** — 公開/限定公開 + role 管理（owner/editor/viewer）
  - **AI-native** — Copilot（ghost shape 提案）/ Chat / Voice / Image 認識

  詳細なリリースノートはルートの `CHANGELOG.md` を参照。

### Patch Changes

- Updated dependencies
  - @edv4h/usketch-core@1.0.0
  - @edv4h/usketch-shared@1.0.0
