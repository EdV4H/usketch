# @edv4h/usketch-store

## 3.16.3

### Patch Changes

- 75943aa: refactor: グループ解除・「子を残して削除」・フリーハンドの「線をつなぐ（グループ）」で、直接の子を探す処理を自前のループではなく store の `getChildShapes` で行うようにした。見つかる子とその順番は変わらない。

## 3.16.2

### Patch Changes

- Updated dependencies [8ddb6c1]
- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-core@3.0.0
  - @edv4h/usketch-shared@4.36.0

## 3.16.1

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-core@2.9.3

## 3.16.0

### Minor Changes

- 546c8b8: 図形の永久削除を追加した。`store.removeShapePermanently(id, { expectedType })`（`removeShapePermanently(store, id)` で呼ぶ）で消した図形は id が記録され、古いコマンドの Undo・版の復元・同期で届いた古い更新や相手の Yjs Undo、後からの参加・再読込で戻らない。消去そのものは Undo に積まれない。
  
  - shared: `BoardStore.removeShapePermanently` / `isPermanentlyRemoved` / `getPermanentlyRemovedIds`（次のメジャーまで省略可）と、`removeShapePermanently` / `isPermanentlyRemoved` ヘルパー。`shape:removed` に `permanent?: true` と消える直前の `shape` を追加
  - store: 記録済み id への `addShape` / `updateShape` を `applyExternal` の中でも捨てる
  - sync: `bindPermanentRemovals(store, doc)` と `DEFAULT_PERMANENT_REMOVALS_MAP_KEY` / `PERMANENT_REMOVAL_ORIGIN`。記録は Y.Doc の `permanentlyRemovedShapes` マップで共有する
  - sync-ywebsocket / sync-localstorage-yjs: `bindPermanentRemovals` を張り、永久削除は自分では `shapes.delete` しない

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-core@2.9.2

## 3.15.1

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-core@2.9.1

## 3.15.0

### Minor Changes

- 56a137e: 読み取り専用のページ（見るだけの人）を足した。
  
  - `BoardStore` に `isReadOnly` / `setReadOnly` / `applyExternal`（任意）。読み取り専用のあいだ、閲覧者自身の Shape の追加・変更・削除は止まり、同期で届く他の人の変更と保存したものの読み込みだけが `applyExternal(store, fn)` で通る。読むときは `isReadOnly(store)`。
  - `createApp` は `page.edit` が無いと読み取り専用で開き、権限が変わったら追う（`readOnly: true` で権限に関係なく読み取り専用にもできる。そのとき `app.permissions` も `page.edit` を不可と答える）。
  - `ToolDefinition.readOnlySafe`: 読み取り専用のページでも使えるツール（select・pan・laser・spotlight・reactions・effect-ripple・spatial-chat）。それ以外のツールには切り替わらず、HUD のツール欄にも出ない（`isToolUsable(store, tool)`）。
  - 選択ツールは読み取り専用では選ぶだけ（移動・リサイズ・回転・他のプラグインのハンドルを出さない）。
  - 同期（sync-localstorage-yjs / sync-ywebsocket）は doc からストアへ入れるときに `applyExternal` を使う。
  - ページを変える HUD の操作に `requires: "page.edit"` を付けた（図形・カード・卓・タイマー・グループ・標高など）。見るだけの人には出ない。

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-core@2.9.0

## 3.14.0

### Minor Changes

- 8d13a3a: 回転した Shape を含む複数選択の回転・リサイズとグループの回転を直す
  
  - 複数選択の回転で、選んだフレームやグループの中身、`attachable.follow` で貼り付いた付箋も一緒に回るようにした（1 つだけ選んだときの回転でも貼り付いた付箋が付いてくる）。
  - 複数選択のリサイズで、回転した Shape が歪まないようにした。90° 刻みの Shape は見た目の向きどおりに伸び（90° / 270° では幅と高さが入れ替わる）、それ以外の角度の Shape は縦横比を保って拡大縮小する。反転したときは、90° 刻み以外の Shape の回転も鏡像になる。
  - `ShapeDefinition.rotatable` と `isShapeRotatable` を追加。省略時は `resizable` に従うので既存の定義の挙動は変わらない。グループは `rotatable: true` になり、単体で選んでも回転できる。
  - `computeGroupBounds(children, rotation?)` は回転した子を見た目の角で囲み、回転したグループにはそのグループの向きでの外枠を返す。
- ba2c89c: Turned zones and player views. A zone turned on the board (a hand across the table) now lays out along its own edges, and its children turn with it so they read the right way up for the player sitting there (every arrangement but `free`; an unturned zone still leaves a child's own turn alone). A turned player view turns the camera the other way, so the seat across the table sees its view upright: `fitViewToScreen`, the `fixed` / `zoom` holds and `isAtView` take the view's turn, the hold keeps it (the camera still can't be turned by hand), and the move to the view swings about the screen's centre. **Add player view** on a turned camera makes a view turned the same way. New in tabletop: `ViewRect` (a box plus `rotation`), `viewRectOf(shape)`, `viewCameraRotation(rect)`, `screenViewRect(viewport, size)` and `rotation` on `createViewShape`. New in store / shared: `animateViewportTo(target, { pivot })` keeps the world point under a screen point moving straight, so a move that also turns the camera doesn't sweep the board off screen.

### Patch Changes

- 5dc7d1b: Rotated shapes are now hit, selected, snapped and dropped into where they are drawn. Snapping compares the bounds of each rotated shape's turned outline (moving and target), never snaps a rotation, and skips the resize of a rotated shape. The marquee tests a rotated shape's drawn outline (contain: all corners; intersect: separating-axis). Auto-attach (frames, attachable stickers) and the drop-target highlight treat a rotated container as its turned box, and the highlight is drawn rotated. The frame, counter, timer, board portal, community region, croupier table/seat, voice notes, open slide, community chat and freedraw shapes now hit-test with `withRotation`, and sticky/text start editing on a double-click anywhere on a rotated note. New in `@edv4h/usketch-shared`: `getShapeCorners`, `getShapeWorldAABB`, `rectIntersectsShape`, `shapeBoxContainsPoint`.
- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-core@2.8.1

## 3.13.2

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-core@2.8.0

## 3.13.1

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-core@2.7.0

## 3.13.0

### Minor Changes

- 3d0a677: `container.autoAttach` のコンテナに、付ける条件を 2 つ足した。
  
  - `container.attachHit: "center"` — 図形の「中心」がコンテナに入れば子にする（中心が出たら外す）。既定の `"contain"`（図形全体が入ったときだけ）は変わらない。カードの置き場や席のように、中身とほぼ同じ大きさのコンテナでも、だいたいの位置に落とせば付く。
  - `container.accepts(child, container)` — 子にする図形を絞る。`false` を返した図形はそのコンテナを素通りし、外側のコンテナ（フレームなど）に付く。
  
  判定は `getContainerAttachHit` / `containerAccepts`（shared）で読む。store の `createContainmentAttacher` / `findAttachParent` は `attachHit` / `accepts` を受け取れるようになり（`isInsideForAttach` も export）、container プラグインがシェイプ定義から渡す。Option+ドラッグの複製の親も同じ規則で決まる。select ツールのドロップ先のハイライトは、ドラッグ中の図形を受け入れないコンテナを飛ばす（ハイライトする位置は今までどおりポインタの下）。

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-core@2.6.3

## 3.12.2

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-core@2.6.2

## 3.12.1

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-core@2.6.1

## 3.12.0

### Minor Changes

- b41ea96: 3D 表示の状態（カメラと 3D の度合い）をコアの状態にしました（3D 標準対応 P1、#1304）。
  
  - **shared**: `Camera3d`（pitch / fov / horizon / height）と `View3dState`（camera ＋ amount）、範囲 `CAMERA_3D_LIMITS`、`createView3dCell` / `view3dCellOf` を追加。`BoardStore` に `getView3d` / `setView3d` / `subscribeView3d` を追加（次のメジャーまでは省略可）。`View3dApi` に `turn()`（3D 表示が viewport を回した角度）を追加
  - **store**: `createBoardStore` が 3D 表示の状態を持ちます。viewport と同じく見る人ごとで同期しません。通知は `subscribe` とは別です
  - **mode7**: カメラと遷移量をコアの状態に置きます。yaw は傾ける層を回すのをやめ、3D の間は viewport の回転（`Viewport.rotation`）として地平線の中央を軸に回し、平らに戻るときに回した分だけ戻します。絵は変わりません。`getRenderedCamera()` と `view3dService` の `camera().yaw` は常に `0` になります
  - **character**: 追従カメラが 3D 表示の回転（`turn()`）を足して追従するので、3D 中に yaw を変えても追従が止まらず、yaw が保たれます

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

## 3.11.6

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [5adf284]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-core@2.5.0

## 3.11.5

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-core@2.4.13

## 3.11.4

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-core@2.4.12

## 3.11.3

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-core@2.4.11

## 3.11.2

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-core@2.4.10

## 3.11.1

### Patch Changes

- ca67108: perf: 図形のドラッグ中に、ボード全体を z 順で並べ直さない。`getShapesSorted()` は zIndex を変えない更新では並びをそのまま使い、更新された図形だけを差し替える。Canvas の描画リストも自前で並べ直さず、ストアの並びを使う。

## 3.11.0

### Minor Changes

- 33a4ef2: feat: フレーム（など子を持つ図形）を削除するとき、中身ごと削除するか、フレームだけ削除して中身を残すかを選べるようにした。ロックの「中身ごとロック / フレームだけロック」（`lockScope: "self"`）と同じ設計。削除・ロックのキー割り当てはホストから変更できる。
  
  - store: `createDeleteShapesCommand(store, shapeIds, scope?)` を追加。`createSetLockedCommand` と同じく `scope: "self"` で自分だけに効く（子は削除した図形の親に付け替わり、位置はそのまま）。複数図形の削除が 1 回の Undo で戻るようにもなった。
  - tool-select: 既定のキーは Delete / Backspace = 中身ごと削除、Shift+Delete / Shift+Backspace = フレームだけ削除、Mod+Shift+L = ロック切替（中身ごと）。フレームだけロックは既定では割り当てなし。
  - tool-select: `createSelectToolPlugin({ keybindings })` で `delete` / `deleteSelf` / `toggleLock` / `toggleLockSelf` のキーを差し替え・無効化できる（既定値は `DEFAULT_SELECT_TOOL_KEYBINDINGS`）。
  - tool-select: ホストのツールバー向けに純関数 `createDeleteSelectionCommand(store, scope?)`（ロック・非表示の図形は除外）と `createToggleLockSelectionCommand(store, scope?)`（全部同じ scope でロック済みなら解除、それ以外はロック）を公開。
  - tool-select: プラグイン破棄時に削除キーの登録を解除するようにした。

### Patch Changes

- 157cce0: perf(store): `createDeleteWithChildrenCommand` が子孫を集めるとき、子孫 1 件ごとにストア全体を走査していたのを、parentId ごとの子の索引を 1 回だけ作って辿るようにした。接続コネクタの判定も配列の `includes` から `Set` に変えた。子の多いフレーム・グループを削除するときの、削除以外の処理時間が 1000 子で約 12ms から約 0.4ms になる。削除・Undo の順序は変わらない。parentId が循環しているデータでも無限再帰せずに終わるようになった。

## 3.10.0

### Minor Changes

- 6f3ef3b: feat(connector): コネクタの自由端点に対応（通常の矢印）。`createConnectorPlugin({ freeEnds: true })` で有効になる（既定は無効で、従来どおり両端とも図形が必要）。
  
  - `connector-draw`（L）とアンカーハンドルからの作成で、図形上なら接続、何もない所ならその座標で端点を固定する（片側だけの接続も可、画面上 4px 未満のドラッグは破棄）
  - フレーム / グループの内側は「何もない所」として扱い、辺の近く（画面上 8px 以内）でだけ接続する
  - 端点ハンドルのドラッグで自由端の移動・図形への接続・切り離しができる
  - 片側接続のコネクタは接続側だけ図形に追従し、接続先の図形が削除されると切り離して自由端になる（select の Delete とグループ削除では Undo で再接続）
  - L ツールはドラッグが始まるまでプレビュー用のコネクタを store に追加しない
  - 端点の解決ロジック（`resolveConnectorEnds` / `moveConnectorEnd` / `computeEndpointDrop` / `findEndShapeAtPoint` など）を export
  - `CascadeDeleteStore` に `updateShape` が必須になった
- 9b3a0a1: feat(tool-select): Option(Alt)+ドラッグで選択図形を複製（Figma と同じく元はその場に残り、複製が動く）。ドラッグ中に Option を押す/離すで複製⇔移動を即切替。ドラッグ中の複製は履歴なしで store に入れて動かすので、共同編集の相手にも複製が動いて見える。ドロップで 1 つの追加コマンドに置き換え、Undo / Redo とも 1 手。動かさずに離したら複製しない。
  
  - **snap（挙動の変更）**: スナップを一時的に切り替えるキーを Alt(Option) から **Ctrl / Cmd** に変更（Alt は複製に使うため）。`altBehavior` オプションは名前を変えずに Ctrl / Cmd の挙動を指定する。
  - tool-select: 複製の純関数 `addDragCopies` / `commitDragCopies` / `removeDragCopies` / `resolveCopyParents` / `duplicateTargetIds` を export。複製の親（フレームへの出し入れ）は containment-attacher と同じ規則で先に決め、追加時に別の reparent が履歴に積まれないようにした。ドラッグ中の Alt キーは preventDefault する（Windows でメニューバーにフォーカスが移らないように）。
  - store: 複製の純関数 `collectWithDescendants` / `connectorsBetween` / `cloneShapes` / `rootShapeIds` / `translateShape`、複数追加を 1 手にする `createAddShapesCommand`、attacher と同じ親の決め方 `findAttachParent` を追加。
  - store: `createContainmentAttacher` は、`parentId` 付きで追加された shape の親を保つ（フレームはまだその shape を含んでいれば、グループは常に）。Cmd+D / ペーストで複製を元フレームに重ねて置いたときに元フレームへ誤って付け替わる問題と、グループの複製で子がグループから外れる問題の修正。
  - store: `cloneShapes` は `isEditing` を引き継がない（複製がテキスト編集モードで始まりフォーカスを奪わない）。
  - keyboard-shortcuts: Cmd+D / ペーストが frame・group の子孫と、それらを結ぶコネクタも複製し、両端とも複製されたコネクタの `sourceId` / `targetId` を複製先へ張り替えるよう修正。Undo 1 回で全体が戻る。確定後は複製元で選択していた図形の複製だけを選択する（間のコネクタは選択しない）。

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-core@2.4.9

## 3.9.2

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-core@2.4.8

## 3.9.1

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-core@2.4.7

## 3.9.0

### Minor Changes

- bfba838: feat(store): `ShapeData.lockScope: "self"` を追加。`"self"` のロックは子孫へ伝播しない (フレームだけロック)。`createSetLockedCommand` に `scope` 引数を追加。

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-core@2.4.6

## 3.8.1

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-core@2.4.5

## 3.8.0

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

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-core@2.4.4

## 3.7.0

### Minor Changes

- 1854e30: feat(store): ズーム倍率クランプ [0.1, 10] を `createBoardStore({ zoomRange })` で設定可能に
  - `BoardStoreOptions.zoomRange?: { min?: number; max?: number }` を追加。`zoomTo` /
    `fitToBounds` のズーム倍率クランプがこれを参照する。既定は現状どおり
    `{ min: 0.1, max: 10 }` で**後方互換**。
  - ホストが ×10 を超えて拡大（または ×0.1 未満に縮小）したい場合にオプトインで可動域を広げられる。
    ```ts
    createBoardStore({ zoomRange: { min: 0.05, max: 40 } });
    ```
  - 非正/非有限の境界や `min > max` の破綻指定は無視して既定へフォールバック。
  - `setViewportConstraint` は commit をさらに絞ることはできるが、この範囲を超えて広げることはできない
    （クランプが先に効くため）。ホストが可動域を広げる正規手段としてこのオプションを使う。
  - `BoardStoreOptions` を index から re-export。

## 3.6.0

### Minor Changes

- 85b766e: feat(store): ビューポート制約フック＋汎用スクロール範囲（描画制限）ヘルパー
  - 全 viewport 変更が通る単一経路 commitViewport に制約関数を適用する
    `BoardStore.setViewportConstraint((vp)=>vp)` / `getViewportConstraint()` を追加
    （setViewport/panBy/zoomTo/animate すべてコミット時に制約を通るので、保存 viewport が
    制約に反しない＝後追いクランプの競合が無い）。型 ViewportConstraint。
  - 汎用の「描画制限」ヘルパーを追加: `clampViewportToBounds(vp, bounds, viewportSize)`（純関数）と
    `boundsConstraint({ getBounds, getViewportSize })`（ViewportConstraint 生成）。任意のプラグイン/
    ホストが `store.setViewportConstraint(boundsConstraint({...}))` でスクロール範囲を設定できる。

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-core@2.4.3

## 3.5.4

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-core@2.4.2

## 3.5.3

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-core@2.4.1

## 3.5.2

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-core@2.4.0

## 3.5.1

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-core@2.3.2

## 3.5.0

### Minor Changes

- 6c6702b: ロジック起点のビューポート移動（ズーム変更・特定位置へのジャンプ・zoom-to-fit）をスムーズにアニメーションさせ、デフォルト ON にした。連続的なインタラクション（ホイールズーム・ドラッグパン・ミニマップドラッグ）は従来どおり即時。
  - store: `animateViewportTo(target, opts?)` を追加（rAF による eased 補間、`prefers-reduced-motion`・rAF 不在・無効時は即時フォールバック、割り込みは即時系メソッドが cancel）。`fitToBounds` は既定でアニメ化。`createBoardStore({ viewportAnimation })` と `setViewportAnimation` / `getViewportAnimation` で enabled/duration/easing を調整可能（既定: 有効・350ms・ease-in-out-cubic）。
  - shared: 各プラグインが個別実装していたジャンプ計算を共通 helper `centerOnWorld` / `zoomBy` / `zoomToLevel` / `fitContent` / `screenCenterWorld` / `getScreenSize` に集約（すべて既定でアニメ）。
  - keyboard-shortcuts / tool-vim / whistle / follow-me / debug-hud を共通 helper に移行。follow-me は追従の応答性のため短めのアニメ（180ms）。

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-core@2.3.1

## 3.4.1

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-core@2.3.0

## 3.4.0

### Minor Changes

- 759e7be: シェイプの **表示/非表示 (`hidden`) と ロック (`locked`)** をコアのシェイプ・プリミティブとして追加（Figma レイヤーパネル相当の基盤ロジック。パネル UI は含まない）。
  - `ShapeData` に `hidden?` / `locked?` を追加。`hidden` は描画・当たり判定・選択・変形の対象外、`locked` は描画はされるが選択・移動・リサイズ・回転・削除の対象外。いずれも**祖先へカスケード**（グループ/フレームを隠す/ロックすると子孫も実効的にそうなる）。
  - 述語ヘルパー: `isShapeHidden`/`isShapeLocked`（自フラグ, `@edv4h/usketch-shared`）、`isEffectivelyHidden`/`isEffectivelyLocked`（祖先解決, `@edv4h/usketch-store`）。
  - コマンド: `createSetHiddenCommand`/`createSetLockedCommand`（id 指定・undo/Yjs 同期対応。ロック中シェイプは canvas 上で選べないため id で切替）。
  - エンジンが尊重: 描画（全レンダラ経路）で hidden を除外、ヒットテスト・矩形選択・リサイズ/回転ハンドル・全選択・削除で hidden+locked を除外。AI シリアライズにも反映。

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-core@2.2.0

## 3.3.1

### Patch Changes

- Updated dependencies [8c1df08]
- Updated dependencies [51216e7]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-core@2.1.0

## 3.3.0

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

## 3.2.0

### Minor Changes

- 05b6e0b: 任意 shape に貼り付いて追従する「アタッチ可能な子」shape をネイティブ対応（#660）。container 機構（親側 opt-in）の逆方向として、child 側で opt-in する `attachable` 宣言を追加。付箋・カードなど非コンテナ shape にも乗せると貼り付き、親移動に追従する。bespoke なドラッグ乗っ取りが不要になり、素の select tool 由来の選択・リサイズ・回転を保てる。
  - `@edv4h/usketch-shared`: `ShapeDefinition.attachable?: { toAny?, follow?, hitTest? }` を追加（`container` と対になる child 側宣言。各値は `boolean | ((data) => boolean)` 述語形）。評価ヘルパー `isAttachable` / `isAttachableFollow` / `getAttachableHitTest` / `attachableAcceptsTarget` を追加。
  - `@edv4h/usketch-tool-helpers`: `collectSelectionWithDescendants` を拡張し、親が非コンテナでも `attachable.follow` を宣言した子は親移動に追従（native move-follow の child 側 opt-in、プラグイン不要）。attachable shape が無いボードでは挙動・コスト共に従来と同一。
  - `@edv4h/usketch-store`: child 主導の reactive attach util `createAttachableAttacher` を追加（`shapes:move-end` を購読し、`hitTest`（center/contain）と `toAny` フィルタで front-most な対象に parentId を付与/解除、循環ガード・undo 対応）。`createContainmentAttacher` は不変。
  - `@edv4h/usketch-plugin-container`: `createAttachablePlugin()` を追加（同 subsystem のため専用パッケージではなく本プラグインから export）。`attachable` を宣言した shape の attach-on-drop を `createAttachableAttacher` で駆動する独立プラグイン（`createContainerPlugin` とは別に register 可能）。follow はプラグイン無しでも native に効き、attach を使うアプリがこの `createAttachablePlugin()` を register する。

### Patch Changes

- Updated dependencies [05b6e0b]
  - @edv4h/usketch-shared@4.3.0
  - @edv4h/usketch-core@2.0.4

## 3.1.0

### Minor Changes

- 8d341b3: コンテナ機構を type 文字列のハードコードからフラグ駆動に開放し、独自コンテナ型シェイプを可能にした（#647）。
  - `@edv4h/usketch-shared`: `ShapeDefinition.container?: { enabled?, selectableChildren?, autoAttach?, layout? }` を追加（各値は `resizable` 同様の `boolean | ((data) => boolean)` 述語形）。評価ヘルパー `isShapeContainer` / `hasSelectableChildren` / `isContainerAutoAttach` / `getContainerLayout` を追加。
  - `@edv4h/usketch-tool-helpers`: `findShapeAtPoint` / marquee / descendant collection の `frame`/`island`/`group` 型ハードコードを撤廃し、`container` フラグ駆動に。frame/island 相当の子は個別選択、group 相当は親ごと選択。
  - `@edv4h/usketch-store`: 汎用 `createContainmentAttacher`（重なりで parentId 付与/解除、循環ガード、undo 対応）を追加。`createCollisionWatcher` に `isContainer` 述語オプションを追加。
  - `@edv4h/usketch-plugin-snap`: `SnapSettings.excludeTargets`（`snap:configure` 経由）を追加。該当シェイプは吸着先候補からも被スナップからも除外。
  - `@edv4h/usketch-plugin-container`（新規）: `container` 定義を持つシェイプのアタッチ・整列（`container.layout`、`stackLayout`/`gridLayout` 同梱）・スナップ除外を `onMutation`/イベントで駆動。
  - `@edv4h/usketch-plugin-shape-frame`: `container: { selectableChildren: true, autoAttach: true }` を付与し、独自の `autoReparent` を撤去して container プラグインの共有アタッチャに一本化。
  - `@edv4h/usketch-plugin-shape-group` / `@edv4h/usketch-plugin-shape-island`: `container` を付与（後方互換。group は selectableChildren なし＝従来の親ごと選択、island は selectableChildren あり）。

### Patch Changes

- Updated dependencies [8d341b3]
  - @edv4h/usketch-shared@4.2.0
  - @edv4h/usketch-core@2.0.3

## 3.0.1

### Patch Changes

- Updated dependencies [3e53816]
  - @edv4h/usketch-shared@4.1.0
  - @edv4h/usketch-core@2.0.2

## 3.0.0

### Major Changes

- fa92cf8: **BREAKING (TypeScript)**: `BoardStore` interface gains three required members — `getDefaultToolId()`, `setDefaultToolId(id)`, `resetToDefaultTool()`. Code that implements or mocks `BoardStore` (or `BoardState`) must add these members.

  Plugins that want to return to the default tool after use now call `store.resetToDefaultTool()` instead of the previous hardcoded `setActiveToolId("select")` pattern. Consumers can change the default with `store.setDefaultToolId(id)` (or read it via `store.getDefaultToolId()`). The initial default remains `"select"`, and a new `default-tool:changed` mutation event is emitted when it changes.

  Fixes #469.

- ad8e01d: `StoreEvent` を型付きの判別ユニオンにし、`shape:updated` に before/after を載せるようにした（#615）。

  **Breaking changes**: `StoreEvent` がオープンな `{ type: string; payload?: unknown }` から閉じたリテラル union になったため、未知の `type` 比較（例: `event.type === "foo"` が TS2367）や `StoreEvent` を自前で構築していたコードはコンパイルエラーになり得る。`BoardStore.updateShape` の `updates` も `Partial<Omit<ShapeData, "id">>` に絞られたため、`updateShape(id, { id })` のような呼び出しは型エラーになる。
  - `StoreEvent` を store が発行する全イベント種別（`shape:added` / `shape:removed` / `shape:updated` / `selection:changed` / `tool:changed` / `default-tool:changed` / `shapes:z-index-initialized` / `viewport:changed` / `style:changed`）を網羅する**閉じた**判別ユニオンに変更。オープンな文字列フォールバックは持たない（混ぜると `"shape:updated"` も `string` に代入可能になり narrowing が効かなくなるため）。`event.type` で絞り込むと `payload` が正しく型付けされる。
  - `type` リテラルの型 `StoreEventType` を追加・エクスポート。
  - シェイプ系イベントの payload を `ids: string[]` に正規化（後方互換のため単一 `id` も併載）。
  - `shape:updated` の payload に `before` / `after`（変更前後の `ShapeData`）を追加し、`ShapeChange` 型として切り出してエクスポート。親の移動に子を追従させる等の購読側が、自前で前回位置を保持しなくても差分を取れるようになり、ドラッグ初手のデルタ取りこぼし（first-step-miss）を防げる。
  - 既存の `event.payload as { id }` 形の購読はそのまま動作（後方互換）。

### Patch Changes

- Updated dependencies [fa92cf8]
- Updated dependencies [ad8e01d]
  - @edv4h/usketch-shared@4.0.0
  - @edv4h/usketch-core@2.0.1

## 2.0.1

### Patch Changes

- Updated dependencies [ee6fc3e]
  - @edv4h/usketch-shared@3.0.0
  - @edv4h/usketch-core@2.0.0

## 2.0.0

### Major Changes

- f8fee37: Remove unused `getConnectorsForShape` export.

  This helper was added speculatively but never called anywhere in the monorepo (the actual delete-cascade logic in `commands.ts:createDeleteWithChildrenCommand` inlines its own connector lookup). Since the function leaks `connector`-specific knowledge (`sourceId` / `targetId` field names, `type === "connector"` check) into the generic store package, removing it both deletes dead code and reduces the store's coupling to a particular shape plugin.

  If you were importing this function externally, replace with an inline implementation or wait for the upcoming `ShapeDefinition.getReferencedShapeIds` registry-based replacement (#584-related).

- 2f4f755: `ShapeData` contract redesign — layered 3-tier extension model. Closes #575.

  ## Breaking changes

  **1. `ShapeData` is now generic and strictly typed.**

  ```ts
  // Before
  interface ShapeData {
    /* core fields */
    [key: string]: unknown; // any field accepted
  }

  // After
  interface ShapeData<TMeta = Record<string, unknown>> {
    id: string;
    type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    style: ShapeStyle;
    rotation?: number;
    zIndex?: string;
    createdAt?: number;
    updatedAt?: number;
    parentId?: string; // NEW — was implicit in plugins
    meta?: TMeta; // NEW — typed domain data
    [key: `x-${string}`]: unknown; // NEW — only `x-*` prefixed keys accepted
  }
  ```

  **2. `_createdAt` / `_updatedAt` renamed** to `createdAt` / `updatedAt` (no leading underscore). The fields are now explicit core fields instead of magic strings stamped by the store.

  **3. `canvas-filter`**: `TimeRangeFilter.field` type is now `"createdAt" | "updatedAt"` (was `"_createdAt" | "_updatedAt"`).

  ## Migration guide

  Shape data can live in three places, in this priority:
  1. **Core fields** — listed explicitly in `ShapeData`. Do not redefine.
  2. **Plugin-intrinsic fields** — declare an extension interface and use it inside your plugin:
     ```ts
     interface TextShapeData extends ShapeData {
       text: string;
       fontSize: number;
     }
     function render(shape: ShapeData) {
       const data = shape as TextShapeData;
       // ...
     }
     ```
  3. **Application/domain data — use `meta` (preferred)**:
     ```ts
     interface WeboardMeta { employeeId?: string }
     const shape: ShapeData<WeboardMeta> = { ..., meta: { employeeId: "emp_1" } };
     ```
  4. **Escape hatch — `x-*` prefix** for top-level fields `meta` cannot cover:
     ```ts
     const shape: ShapeData = { ..., "x-legacyFlag": true };
     ```

  Previously any field name was allowed via `[key: string]: unknown`. That is no longer the case: fields outside the `x-*` namespace must be defined by a plugin extension interface or core.

  If you persisted shapes with top-level domain fields like `{ employeeId: "emp_1" }`, either move them to `meta.employeeId`, or rename to `x-employeeId`. If you stamped shapes with `_createdAt` / `_updatedAt`, rename to `createdAt` / `updatedAt` in stored data.

  See the [shape-system](https://usketch.dev/docs/concepts/shape-system/) and [shape-plugin guide](https://usketch.dev/docs/guides/shape-plugin/) for the full contract.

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
