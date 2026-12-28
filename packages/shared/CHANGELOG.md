# @edv4h/usketch-shared

## 4.36.0

### Minor Changes

- 8ddb6c1: **破壊的変更**: プラグインとコアのキーは推奨値になり、既定ではどの操作にもキーが付かなくなった。キーはホストが選ぶ。
  
  今までと同じキーを使うには、プリセットを渡す:
  
  ```ts
  import { createApp, RECOMMENDED_KEYMAP_PRESET } from "@edv4h/usketch-core";
  
  createApp({ store, plugins, keymap: { preset: RECOMMENDED_KEYMAP_PRESET } });
  ```
  
  - `KeymapPreset`（`{ id, label?, suggested?, keys? }`）で自分の一式を作れる。`keymap.setPreset()` / `getPreset()` で実行中に切り替えられ、閲覧者の付け替えは変わらない。
  - ホストが直接登録したキー、`createApp({ keymap: { keys } })`、プラグインのオプションで渡したキーは、プリセットなしで効く。プラグインはオプション由来のキーに `keysFrom: "host"` を付ける。
  - `KeyBinding.suggestedKeys` で推奨キーを読める。
  - 自前で keydown を見ていたキーを keymap に移した: Control HUD の表示切替（`` ` ``）、コマンドパレット（`/` と `Mod+K`）、発表の Space / PageUp / PageDown。ホストが `app.shortcuts.handleKeyDown` に渡した keydown で動く。発表のキーは発表中だけ効き、ほかの操作より優先する。
  - Control HUD は、表示切替のキーがないときは画面下の案内を押して開ける。

## 4.35.0

### Minor Changes

- ecf7938: Background patterns: shared geometry and a host-settable look.
  
  - shared: `rotatedPatternFrame` (moved from bg-grid's internal `rotatedGridFrame`) and `flatPatternOffset` place a world-anchored repeating pattern in a `fixed` layer under camera rotation and 3D overscan, so other background layers can reuse them. `BgStyle` / `BgStylePatch` / `resolveBgStyle` / `mergeBgStyle` / `bgStylePatchTargets` / `isBgColor` describe a pattern's color and opacity.
  - bg-grid / bg-dots: `createGridBgPlugin({ style })` / `createDotsBgPlugin({ style })` set the default line / dot color and opacity. At runtime the `bg:set-style` event or the typed services `gridBgService` / `dotsBgService` (`getStyle` / `setStyle`) change it: a value sets a field, `null` puts it back to the default, a missing field is kept, and `target: "grid" | "dots"` limits the event to one pattern. Region exports use the current look. The built-in look is unchanged.
  - bg-grid / bg-dots: visibility, overscan and style are now kept per plugin instance instead of module-wide, so two boards on one page no longer share them.
  - bg-dots: the dots now follow camera rotation and extend past the screen in 3D (`view3dOverscan`), like the grid.
- 96cc840: fix(tool-select): emit `shape:clicked` so a connector's label can be edited by double-click.
  
  `@edv4h/usketch-plugin-shape-connector` has listened for `shape:clicked` since the label editor was added, but nothing ever emitted it, so the inline label editor never opened. The select tool now emits `{ shapeId }` when it is pressed on a shape, and `CoreEventMap` declares the event.

## 4.34.0

### Minor Changes

- 546c8b8: 図形の永久削除を追加した。`store.removeShapePermanently(id, { expectedType })`（`removeShapePermanently(store, id)` で呼ぶ）で消した図形は id が記録され、古いコマンドの Undo・版の復元・同期で届いた古い更新や相手の Yjs Undo、後からの参加・再読込で戻らない。消去そのものは Undo に積まれない。
  
  - shared: `BoardStore.removeShapePermanently` / `isPermanentlyRemoved` / `getPermanentlyRemovedIds`（次のメジャーまで省略可）と、`removeShapePermanently` / `isPermanentlyRemoved` ヘルパー。`shape:removed` に `permanent?: true` と消える直前の `shape` を追加
  - store: 記録済み id への `addShape` / `updateShape` を `applyExternal` の中でも捨てる
  - sync: `bindPermanentRemovals(store, doc)` と `DEFAULT_PERMANENT_REMOVALS_MAP_KEY` / `PERMANENT_REMOVAL_ORIGIN`。記録は Y.Doc の `permanentlyRemovedShapes` マップで共有する
  - sync-ywebsocket / sync-localstorage-yjs: `bindPermanentRemovals` を張り、永久削除は自分では `shapes.delete` しない

## 4.33.0

### Minor Changes

- 1b665c3: Let a container be clicked when it is laid on a picture.
  
  - `container.winsOverBackdrop` (default `false`): a container with selectable children (a frame) is picked only where no other shape is hit, so a card slot laid on a board picture could never be clicked. With `true`, a click on the container picks it over its backdrop: a shape drawn behind it whose bounds wholly enclose it. Other shapes (a card lying partly under it, a shape drawn on top) still win as before. `containerWinsOverBackdrop(def, shape)` reads it.
  - Tabletop zones set `winsOverBackdrop: true`, so a zone laid on a board picture can be clicked and selected.

## 4.32.0

### Minor Changes

- 61ee9e6: CASL のアダプター `@edv4h/usketch-permissions-casl` を足した。
  
  - `createCaslPermissionProvider({ rules })`: CASL のルールで答える `PermissionProvider`（ブラウザ用）。`update(rules)` でルールを差し替えると HUD・読み取り専用がすぐ追う。
  - `createCaslServerResolver({ loadRules })` / `createCaslSnapshot(rules)`: サーバー（Workers / Durable Object）用。判定とブラウザへ送るルールを返す。
  - 権限の名前は CASL の「操作 + 対象」に分けて聞く（`"page.edit"` → `edit` on `page`、`"<plugin id>:<op>"` → `<op>` on `<plugin id>`）。聞くときの resource が対象の中身なので、条件付きのルール（`{ ownerId: userId }`）が効く。
  
  shared に `scopePermissions(base, resource)` を足した: resource を省いて聞かれたら、そのページ（など）について聞く。ホストがページごとの App に渡すときに使う。
- 56a137e: 読み取り専用のページ（見るだけの人）を足した。
  
  - `BoardStore` に `isReadOnly` / `setReadOnly` / `applyExternal`（任意）。読み取り専用のあいだ、閲覧者自身の Shape の追加・変更・削除は止まり、同期で届く他の人の変更と保存したものの読み込みだけが `applyExternal(store, fn)` で通る。読むときは `isReadOnly(store)`。
  - `createApp` は `page.edit` が無いと読み取り専用で開き、権限が変わったら追う（`readOnly: true` で権限に関係なく読み取り専用にもできる。そのとき `app.permissions` も `page.edit` を不可と答える）。
  - `ToolDefinition.readOnlySafe`: 読み取り専用のページでも使えるツール（select・pan・laser・spotlight・reactions・effect-ripple・spatial-chat）。それ以外のツールには切り替わらず、HUD のツール欄にも出ない（`isToolUsable(store, tool)`）。
  - 選択ツールは読み取り専用では選ぶだけ（移動・リサイズ・回転・他のプラグインのハンドルを出さない）。
  - 同期（sync-localstorage-yjs / sync-ywebsocket）は doc からストアへ入れるときに `applyExternal` を使う。
  - ページを変える HUD の操作に `requires: "page.edit"` を付けた（図形・カード・卓・タイマー・グループ・標高など）。見るだけの人には出ない。

## 4.31.0

### Minor Changes

- 5dc7d1b: Rotated shapes are now hit, selected, snapped and dropped into where they are drawn. Snapping compares the bounds of each rotated shape's turned outline (moving and target), never snaps a rotation, and skips the resize of a rotated shape. The marquee tests a rotated shape's drawn outline (contain: all corners; intersect: separating-axis). Auto-attach (frames, attachable stickers) and the drop-target highlight treat a rotated container as its turned box, and the highlight is drawn rotated. The frame, counter, timer, board portal, community region, croupier table/seat, voice notes, open slide, community chat and freedraw shapes now hit-test with `withRotation`, and sticky/text start editing on a double-click anywhere on a rotated note. New in `@edv4h/usketch-shared`: `getShapeCorners`, `getShapeWorldAABB`, `rectIntersectsShape`, `shapeBoxContainsPoint`.
- 8d13a3a: 回転した Shape を含む複数選択の回転・リサイズとグループの回転を直す
  
  - 複数選択の回転で、選んだフレームやグループの中身、`attachable.follow` で貼り付いた付箋も一緒に回るようにした（1 つだけ選んだときの回転でも貼り付いた付箋が付いてくる）。
  - 複数選択のリサイズで、回転した Shape が歪まないようにした。90° 刻みの Shape は見た目の向きどおりに伸び（90° / 270° では幅と高さが入れ替わる）、それ以外の角度の Shape は縦横比を保って拡大縮小する。反転したときは、90° 刻み以外の Shape の回転も鏡像になる。
  - `ShapeDefinition.rotatable` と `isShapeRotatable` を追加。省略時は `resizable` に従うので既存の定義の挙動は変わらない。グループは `rotatable: true` になり、単体で選んでも回転できる。
  - `computeGroupBounds(children, rotation?)` は回転した子を見た目の角で囲み、回転したグループにはそのグループの向きでの外枠を返す。
- 9aa4ddb: Rotated shapes no longer slide when their size changes. A single-shape resize of a rotated shape keeps the edge or corner opposite the handle where it is on screen, also across a flip (it used to drift, and a flip jumped sideways). Editable text shapes (sticky notes etc.) that grow while typing keep their top-left corner in place when rotated. The rotation zone at a selection's corners now starts only outside the shape, so grabbing a shape just inside a corner moves it instead of rotating it. New in `@edv4h/usketch-shared`: `placeLocalBox(local, pivot, angleDeg)` and `keepRotatedTopLeft(shape, width, height)`.
- ba2c89c: Turned zones and player views. A zone turned on the board (a hand across the table) now lays out along its own edges, and its children turn with it so they read the right way up for the player sitting there (every arrangement but `free`; an unturned zone still leaves a child's own turn alone). A turned player view turns the camera the other way, so the seat across the table sees its view upright: `fitViewToScreen`, the `fixed` / `zoom` holds and `isAtView` take the view's turn, the hold keeps it (the camera still can't be turned by hand), and the move to the view swings about the screen's centre. **Add player view** on a turned camera makes a view turned the same way. New in tabletop: `ViewRect` (a box plus `rotation`), `viewRectOf(shape)`, `viewCameraRotation(rect)`, `screenViewRect(viewport, size)` and `rotation` on `createViewShape`. New in store / shared: `animateViewportTo(target, { pivot })` keeps the world point under a screen point moving straight, so a move that also turns the camera doesn't sweep the board off screen.

## 4.30.0

### Minor Changes

- 3566290: HUD に、プラグインの UI を置ける場所を 2 つ足しました。どちらも HUD を閉じていても画面に残ります。
  
  - サイドパネル: `ctx.hud.registerPanel({ ..., placement: "side" })` で、画面の右にタブで並ぶパネルになります。`openSidePanel` / `toggleSidePanel` / `closeSidePanel` / `getOpenSidePanel` で開け閉めします。
  - 状態表示: `ctx.hud.registerStatus({ id, get, subscribe })` で、画面の上の真ん中に短い文（色とボタン 1 つ付き）を出します。接続の状態や「追従中」のような今の状態を知らせるのに使います。`requires` で権限の無い人には隠せます。

## 4.29.0

### Minor Changes

- 66e8499: 権限の口を足しました。`createApp({ permissions })` に `PermissionProvider`（`can` / `subscribe`）を渡すと、プラグインは `ctx.permissions`（`permissionsOf(ctx)`）で「この人はこれをしてよいか」を聞けます。省略すると全部可で、今までと同じです。
  
  - shared: `PermissionProvider` / `PermissionSnapshot` / `ServerPermissionResolver` などの型、コアの権限名 `PERMISSIONS`、素朴なアダプター（`allowAllPermissions` / `denyAllPermissions` / `createStaticPermissionProvider`）、`isPermitted` / `permissionsOf`。`PluginAction` / `HudSettingsDescriptor` / `HudPanel` に `requires` を足しました。
  - core: `createApp({ permissions })`、`app.permissions` と `ctx.permissions`。
  - debug-hud: `requires` の権限が無い操作・設定・パネルを隠し、権限が変わると出し直します。

## 4.28.0

### Minor Changes

- 3d0a677: `container.autoAttach` のコンテナに、付ける条件を 2 つ足した。
  
  - `container.attachHit: "center"` — 図形の「中心」がコンテナに入れば子にする（中心が出たら外す）。既定の `"contain"`（図形全体が入ったときだけ）は変わらない。カードの置き場や席のように、中身とほぼ同じ大きさのコンテナでも、だいたいの位置に落とせば付く。
  - `container.accepts(child, container)` — 子にする図形を絞る。`false` を返した図形はそのコンテナを素通りし、外側のコンテナ（フレームなど）に付く。
  
  判定は `getContainerAttachHit` / `containerAccepts`（shared）で読む。store の `createContainmentAttacher` / `findAttachParent` は `attachHit` / `accepts` を受け取れるようになり（`isInsideForAttach` も export）、container プラグインがシェイプ定義から渡す。Option+ドラッグの複製の親も同じ規則で決まる。select ツールのドロップ先のハイライトは、ドラッグ中の図形を受け入れないコンテナを飛ばす（ハイライトする位置は今までどおりポインタの下）。

## 4.27.0

### Minor Changes

- ee82044: CSS 3D 表示で、丘の陰にある Shape を地形で隠すようにしました（#1304）。これまで Shape は DOM なので WebGL の地形より常に手前に描かれ、丘の向こうでも透けて見えていました。elevation が Shape の上に「カバー」の canvas を重ね、地形が Shape より目に近い画素だけ地形を描き直します。斜面に寝ている Shape は足元の地面に食われないようにしています。
  
  - shared: `view3dShapeFacesIn`（3D 表示で各 Shape が描かれている面）と `View3dPickApi.facesInView`
  - canvas-engine: Canvas が `facesInView` を提供
  - elevation: 表示設定 `coverShapes`（既定オン、HUD「標高の表示」の「3D で丘の陰の Shape を隠す」で切り替え）とプラグインオプション `coverShapes` / `coverOrder`（既定 52）。GPU 3D レンダラーは深度で前後を付けるので使いません
- 98df25b: 3D 表示の選択枠で、地形に隠れた部分を薄い点線で描くようにしました（#1304）。丘の向こうの Shape を選んでも、枠が地形を突き抜けて見えなくなります。輪郭を地形で切り分ける `quadOutlineRuns` と、`view3dPickService` の `outlineRunsOf` を追加しました。
  
  隠れた部分の見せ方は選択ツールの `occludedOutline` オプションで選べます。`"dashed"`（既定）は薄い点線、`"hidden"` は描きません。実行中は `select:configure` イベントに `{ occludedOutline }` を渡して切り替えられます。
- e2d6d5e: 3D 表示で選択枠が地面の高さ 0 に描かれ、丘の上の Shape・箱の天面・浮いた Shape・立った看板とずれていたのを直しました（#1304）。選択ツールは 3D の間、各 Shape が実際に描かれている面の輪郭を傾かない層に重ねて描き、平面用の枠とハンドルは隠します。`shapeView3dQuad` / `projectQuad3d` と、`view3dPickService` の `outlineOf` を追加しました。

## 4.26.0

### Minor Changes

- db5c6f9: 3D ビューで何がポインターの下にあるかをコアで求められるようになりました（3D 標準対応 P7、#1304）。
  
  - `shapeView3dFaces` / `flatQuad3d` / `flatShapeView3dHeight`: 3D の Shape の面・壁・影がどこにあるか（どの 3D レンダラーも同じ置き方をします）
  - `pickView3d`: 画面の点の下にあるもの（立った Shape の面、地面に置かれた平らな Shape、地面）を、Shape の箱の中の点に戻して返します。`view3dRay` / `rayQuad` / `view3dCamera` / `view3dProjection` / `view3dDragPoint` も公開します
  - `view3dPickService`: キャンバスが 3D の当たりを答えるサービス（キャンバスの上の層が使います）
  - `isView3dShown(store)`: ボードがいま 3D で見えているか

## 4.25.0

### Minor Changes

- 8ff6829: 高さの窓口を 1 つにしました（3D 標準対応 P3a、#1469）。今の動きは変わりません。
  
  - **shared**: `boardHeight(services)` を追加。地面（`ground`）と固体（`solid`）の提供元を `register({ id, kind, priority, active, heightAt })` で登録し、`groundAt` / `solidAt` / `surfaceAt` / `owner` / `subscribe` で読みます。地面は優先度が一番高い有効な提供元が答え、固体は全部の中で一番高いものです
  - **core**: プラグインの `ctx.height` と `app.height` に同じ窓口を入れます（`ctx.height` は次のメジャーまで省略可。古い core と組むプラグインは `boardHeight(ctx.services)` を使います）
  - `groundHeightService` / `solidHeightService` は次のメジャーまでこの窓口の互換層です。窓口が答え、まだこれらを provide するプラグインの高さも窓口に入ります
- 1884f5a: 3D 表示で、層をまたいで奥行きどおりに重ねる「奥行きステージ」を実験的に追加しました（3D 標準対応 P6a）。既定はオフで、今の見た目は変わりません。
  
  - **shared**: 層の 3D での見え方 `LayerView3d` に `ground`（自分で地面を描く層。傾けず、奥行きで並べるレンダラーでは地面に立つものより奥に置く）を追加しました
  - **css3d-renderer**: `setDepthStage(on)` / `isDepthStage()`、オプション `depthStage` / `hud`、HUD の設定「奥行きで重ねる（実験）」を追加しました。オンにすると、立てた看板の後ろにいるキャラクターが看板に隠れるなど、傾けた層の中身が層の順ではなく実際の奥行きで重なります。純関数 `depthStageRules` も公開します
  - **elevation**: 3D の地形メッシュの層が `view3d: "ground"` を宣言します
- 2f8aab7: 3D の Shape を CSS 3D レンダラーが描くようにしました（3D 標準対応 P4c、#1473）。絵は変わりません。
  
  - **shared**: `shapeClaims(services)` を足しました。3D などで別に描く Shape を、2D のレンダラーが飛ばすための宣言です（`claim(source, ids)`）。shape-3d の `createView3dTracker` / `STAGE_3D_EVENT` もここへ移しました
  - **dom-renderer**: `shapeClaims` で宣言された Shape を描きません。`renderer:hide-shapes` イベントも次のメジャーまで聞きます
  - **css3d-renderer**: stand / box / float と種別ごとの `render3d` を描く層（`shape-3d`）を持つようになりました。種別の 3D は `ShapeDefinition.view3d`（と `ctx.shapes.configureView3d`）から読むので、shape-3d プラグインが無くても 3D の Shape が立ちます。起伏のある地形の上の平らな Shape を地形の高さに乗せる処理も既定で行います。React と dom-renderer に依存するようになりました
  - **shape-3d**: 自分では描かず、種別の表と描画の上限を `css3dShapeSourceService` でレンダラーに渡します。配置の関数（`shapePose` など）と `SHAPE_3D_LAYER_ID` はレンダラーからの再 export として次のメジャーまで残します
- 1db8c0c: 3D 表示で、丘や崖の陰に入った看板やキャラクターを薄くするようにしました（3D 標準対応 P6b）。これまでは標高の丘の向こうにあるものが丘の手前に描かれていました。
  
  - **shared**: 視点の位置 `cameraEye(view)` と、地面が点を隠すかを調べる `isOccluded(point, view, heightAt)` を追加しました。レンダラーが「地形の陰」を答える `view3dOcclusionService`（`hidden` / `look` / `subscribe`）と `occludedStyle`・`OCCLUDED_OPACITY` も追加しました
  - **css3d-renderer**: `view3dOcclusionService` を出し、3D の Shape は上端が陰に入ると薄くします（箱は面ごと、自前の 3D 表現は隠す）。オプション `occlusion`（`"fade"` 既定 / `"hide"` / `"none"`）、`setOcclusion` / `getOcclusion`、HUD の「地形の陰」を追加しました。答えは 100ms 使い回し、1 フレームで調べ直すのは 40 個までです
  - **character**: 体の中ほどが陰に入ると、描き手に `occluded`（`"fade"` / `"hide"`）を渡します。`"hide"` のときはプラグインが隠し、影も一緒に薄く／隠します
- 34232b1: 追従カメラをコア（shared）に置きました（3D 標準対応 P5、#1478）。動きは変わりません。
  
  - **shared**: `follow-view` を足しました。動くものを画面の決まった位置に置き続け（`fixed` / 向きに合わせて回す `rotate`）、3D 表示中はカメラの高さを足元の地面に合わせます。自分でフレームを回す呼び手向けの `createFollowView({ store, services })`（`step` / `reset` / `releaseHeight` / `onPan` / `viewTurn`）と、目標だけ渡せば自分のループで追う `followView(board, target, options)` があります。計算は純関数（`followRotation` / `easeFollowFocus` / `followCameraHeight` / `followViewport` / `smoothingAlpha` ほか）でも使えます
  - **character**: 追従カメラを shared の `createFollowView` で動かすようになりました。`character-camera` の export（`targetRotation` / `easeFocus` / `CameraFocus` など）は次のメジャーまで残します
- 458decc: 3D 表示を WebGL2 で描く GPU レンダラーを、実験として追加しました（3D 標準対応 P6g-1、#1304）。既定の描画（CSS 3D）は変わりません。
  
  - **gpu3d-renderer（新規・実験中）**: CSS 3D レンダラーの代わりに追加すると、地面（背景色とグリッド）と GPU で描くプラグインの絵を、深度バッファ付きの 1 枚のキャンバスに描きます。この版では Shape やキャラはまだ描きません
  - **shared**: どの 3D レンダラーでも同じ形で取れる `view3dRendererService`（`View3dRendererApi`）と、プラグインが GPU レンダラーのキャンバスに描くための描画フック `view3dGl` / `view3dGlService`（`View3dGlApi`・`View3dGlDrawable`）、深度の揃え方 `VIEW3D_DEPTH_GLSL` / `VIEW3D_DEPTH_RANGE_PX` を追加しました
  - **css3d-renderer**: `view3dRendererService` も提供します（`Css3dRendererApi` はその拡張）。もう 3D レンダラーがあるボードでは何もしません
  - **mode7**: 3D レンダラーを `view3dRendererService` から取ります（無ければ従来どおり CSS 3D レンダラーを探し、それも無ければ自分で用意）
  - **elevation**: GPU レンダラーが描いている間は、地形のメッシュを自分のキャンバスではなく GPU レンダラーのキャンバスに描きます
- b86508c: 層が 3D 表示での見え方を宣言できるようにし、描画距離をコアの状態にしました（3D 標準対応 P2a、#1466）。絵は変わりません。
  
  - **shared**: `Layer.view3d`（`tilt` / `depth` / `screen` / `hidden`、型 `LayerView3d`）と `SelectionForeground.view3d` を追加。`View3dState.drawDistance`、`view3dOverscanPx`、`LayerRenderContext.view3dOverscan` を追加
  - **canvas-engine**: 層の wrapper に `data-view3d` を付け、3D 表示中は背景を奥まで敷く幅（オーバースキャン）を `view3dOverscan` で各層に渡します。カメラの高さが毎フレーム変わっても、この値が変わらなければ層を描き直しません
  - **mode7**: 描画距離をコアの状態に置きます。`view3d` を宣言した層も傾けます（`tiltLayerIds` を渡したときはその一覧のまま）。`hidden` を宣言した層は 3D の間は出しません
  - **bg-grid / elevation**: オーバースキャンを `view3dOverscan` から読みます（`bg-grid:set-overscan` イベントも次のメジャーまで読みます）
  - **各プラグイン**: Mode 7 が既定で傾けていた層に `view3d` を宣言しました（崖・3D Shape・キャラは `depth`）
- 77babb1: マルチページ: 履歴をページ対応
  
  - `@edv4h/usketch-shared`: `HistoryCommit.layout` を追加。`"pages"` のコミットは tree がページ（pageId → そのページの tree）で並ぶ。無いコミット（今までのもの）はハッシュも中身も変わらない
  - `@edv4h/usketch-sync`: `LEGACY_PAGE_ID_KEY` と `getLegacyPageId(root)` を追加。ページ形式にする前の中身が移ったページ（記録が無ければ先頭ページ）
- 4846cdc: 3D 表示の投影をコアの 1 か所にまとめた（3D 標準対応の P1、#1304）:
  
  - shared: Mode 7 の投影の純関数を追加。`projectStagePoint` / `unprojectStagePoint`（傾ける前の画面の px）、`projectWorld` / `unprojectWorld`（world 座標と高さ）、凹凸のある地面でポインターの下の地点を探す `unprojectOnGround`、層の CSS の `tiltCss`、シェーダー用の 4×4 行列 `viewMatrix`（タイルの角などを原点にでき、遠くの座標でも float32 の精度を落とさない）。
  - mode7: `projectToGround` / `unprojectFromGround` / `tiltOrigin` / `tiltTransform` は shared の関数を使うようにした（名前と結果は同じ）。
  - elevation: Mode 7 のメッシュの頂点シェーダーを shared の `viewMatrix` に置き換え、`projectLifted` も shared の関数を使うようにした（絵は同じ）。
- 7b1ec3c: Plugins can add their own handles to the select tool. `ctx.ui.selectionHandles` (`SelectionHandleProvider`, `app.selectionHandles`) takes a provider that lists handles for the current selection / hover, draws them, and runs a drag when one is pressed. The select tool hit-tests them after its own rotation / resize handles (which always win; a handle sitting on one is not shown), draws them in one layer above the selection frame (`SELECT_TOOL_LAYER_IDS.handles`, order 81), sets their cursor through its own cursor override, passes them its overlay colors, and hides them while it moves, resizes or rotates shapes or draws a marquee. A press on a handle that does nothing selects the handle's shape.
  
  The connector's end handles and anchor dots now use it (`CONNECTOR_HANDLE_IDS`), instead of their own layers. This fixes: a dot drawn on top of a resize handle stealing the press; a click on a hovered shape's edge dot doing nothing; the shape under the pointer showing its dots during an end drag; handles drawn in a fixed blue instead of the selection color; and drag state shared between two boards on one page. The `connector-endpoints` and `connector-anchor-handles` layers are gone (`CONNECTOR_LAYER_IDS.endpoints` / `.anchorHandles` are deprecated); to turn the dots off at runtime, use `app.selectionHandles.unregister(CONNECTOR_HANDLE_IDS.anchors)`. The handles need a select tool from this release.
  
  mode7 tilts the new handles layer with the board.
- cf04198: 3D の Shape の当たり判定（壁・乗れるブロック）をコアに移しました（3D 標準対応 P4b、#1473）。動きは変わりません。
  
  - **shared**: 当たり判定を `shape-solids.ts` に移しました。`createShapeSolids()` は Shape の `view3d` と型ごとの 3D 設定から固体の高さを答えます（`shapeSolidsService`）。`shapeView3dFoot` / `shapeView3dAnchor` も公開します
  - **core**: ボードの Shape の固体を `ctx.height` に登録し、`shapeSolidsService` で提供します。shape-3d プラグインが無くても、`view3d` を持つ Shape にキャラクターがぶつかります
  - **shape-3d**: コアの固体を使い、自分の型の設定と「3D のときだけ当たる」設定を渡すだけになりました。古いコアでは今まで通り自分で登録します。`shape-3d-collision` の export は shared からの再 export として次のメジャーまで残します
- 5916c16: Shape の 3D をコアのデータにしました（3D 標準対応 P4a、#1473）。絵は変わりません。
  
  - **shared**
    - `ShapeData.view3d`（stand / box / float、高さ、向き、影、当たり判定）を追加
    - 読み書きの純関数（`readShapeView3d`、`resolveShapeView3d`、`storedShapeView3d`、`shapeView3dPatch` など）を追加
    - `ShapeDefinition.view3d`（`modes` / `default` / `render3d`）を追加
    - 次のメジャーまで、書くときは `view3d` と `x-shape-3d` の両方に書きます。読むときは、まだ `x-shape-3d` があればそちらを読みます（古いクライアントはそちらにしか書かないため）
  - **core**: `ctx.shapes.configureView3d(type, view3d)` で、ホストが種別ごとの 3D を上書きできます（`getView3d` / `subscribeView3d` も追加。次のメジャーまで省略可）
  - **shape-3d**: 各種別の宣言とホストの上書きを読みます。`types` オプション・`registerType`・組み込みの表は、まだ宣言していない種別のため次のメジャーまで残します
  - **各 Shape プラグイン**: 自分の 3D を宣言します
    - rectangle・rounded-rect・sticky・card・frame・image は箱にもなれます
    - embed・openui は 3D にしません
- b41ea96: 3D 表示の状態（カメラと 3D の度合い）をコアの状態にしました（3D 標準対応 P1、#1304）。
  
  - **shared**: `Camera3d`（pitch / fov / horizon / height）と `View3dState`（camera ＋ amount）、範囲 `CAMERA_3D_LIMITS`、`createView3dCell` / `view3dCellOf` を追加。`BoardStore` に `getView3d` / `setView3d` / `subscribeView3d` を追加（次のメジャーまでは省略可）。`View3dApi` に `turn()`（3D 表示が viewport を回した角度）を追加
  - **store**: `createBoardStore` が 3D 表示の状態を持ちます。viewport と同じく見る人ごとで同期しません。通知は `subscribe` とは別です
  - **mode7**: カメラと遷移量をコアの状態に置きます。yaw は傾ける層を回すのをやめ、3D の間は viewport の回転（`Viewport.rotation`）として地平線の中央を軸に回し、平らに戻るときに回した分だけ戻します。絵は変わりません。`getRenderedCamera()` と `view3dService` の `camera().yaw` は常に `0` になります
  - **character**: 追従カメラが 3D 表示の回転（`turn()`）を足して追従するので、3D 中に yaw を変えても追従が止まらず、yaw が保たれます
- d0635ab: 3D の Shape を GPU 3D レンダラー（実験中）でも立てて描くようになりました（3D 標準対応 P6g-2b、#1304）。CSS 3D の絵は変わりません。
  
  - **shared**: どの Shape をどう 3D で描くかの決め方を、2 つの 3D レンダラーで共通にしました。`selectView3dShapes` / `View3dShapeLimits` / `DEFAULT_VIEW3D_SHAPE_LIMITS` / `sanitizeView3dShapeLimits` / `GROUND_FLAT_VIEW3D` / `view3dShapeSourceService`（キーは css3d-renderer のまま）/ `declaredView3dShapeTypes` / `view3dShapeHeading` / `view3dShapeWallColor` / `lerpAngle` を追加
  - **css3d-renderer**: 上を使うようにしました。`selectShapes3d` / `Css3dShapeLimits` / `DEFAULT_CSS3D_SHAPE_LIMITS` / `GROUND_FLAT_PARAMS` / `css3dShapeSourceService` / `sanitizeCss3dShapeLimits` / `lerpAngle` / `wallColor` は shared の同じものの別名として残ります
  - **gpu3d-renderer**: 立てる・箱・浮かせるの Shape を、CSS 3D レンダラーと同じ位置・向き・高さで描きます。深度を持つので、地形や他の 3D の Shape と前後で隠し合います。影も描きます

### Patch Changes

- 4a0ff52: 地面と固体の高さを、ボードの高さの窓口（`ctx.height` / `boardHeight`）から読み書きするようにしました（3D 標準対応 P3b、#1469）。今の動きは変わりません。
  
  - **map**: 地形を地面の提供元（優先度 0、`heightEnabled` のときだけ）として登録します。崖は「地面の持ち主が map のとき」だけ描きます
  - **elevation**: 標高を地面の提供元（優先度 `ELEVATION_GROUND_PRIORITY` = 10、場があるときだけ）として登録します。map を包む処理をやめたので、プラグインの並び順によりません。古い map のために `setHeightEnabled` での切り替えは次のメジャーまで続けます
  - **shape-3d**: 当たり判定を固体の提供元として登録し、地面の高さを窓口から読みます
  - **character**: 地面と固体の高さを窓口から読みます
  - `groundHeightService` / `solidHeightService` は窓口が答え続けるので、これらを読む・provide する古いプラグインとも組めます

## 4.24.0

### Minor Changes

- b16cfe8: Git 風のボード履歴の部品を追加。シェイプを正規化 JSON にして SHA-256 で content-address する `snapshotShapes` / `createBlob` / `createTree` / `createCommit`、ハッシュ比較だけで変化したシェイプを出す `diffTrees`、フィールド単位の `diffShapeFields`、過去の版に戻す編集を計算する `planRestore` と、それを BoardStore に適用する `applyRestorePlan` / 1 手で undo できる `createRestoreCommand` を公開する。Web Crypto だけに依存するので、ブラウザ・Workers・Node.js 19+ のどこでも同じハッシュになる。
- d81aad4: Add `ctx.keymap` / `app.keymap`: one registry for every key binding, with overlap detection and rebinding. `ctx.shortcuts.register` and `ToolDefinition.shortcut` now register `"press"` bindings in it (attributed to the calling plugin), and plugins can declare `"hold"` keys (`KeyboardEvent.code`s) that they keep handling themselves, checking `keymap.claims(id, event)` first. When several bindings match one key, those whose `when()` holds and with the highest `priority` are the candidates, and a configurable conflict policy picks who acts: `"first"` (default; the plugin listed first in `createApp({ plugins })`), `"last"` (the plugin listed last), `"all"`, or a custom function. Set it with `createApp({ keymap: { conflictPolicy } })` or switch it at runtime with `keymap.setConflictPolicy`. `keymap.getConflicts()` lists the overlaps, and `createApp({ keymap: { warnConflicts: true } })` warns about them at startup. Hosts can replace defaults with `createApp({ keymap: { keys } })`, and viewers can rebind with `keymap.setKeys` / `resetKeys` (persist `getOverrides()` and pass it back as `keymap.overrides`).
  
  Combos: `Mod` is the platform accelerator, and hosts choose how it matches with `createApp({ keymap: { mod } })` — `"platform"` (default: Cmd on macOS, Ctrl elsewhere; on a Mac, Ctrl is a separate key) or `"either"` (Cmd and Ctrl both). Shifted symbols and digits also match by physical key (`Shift+1`, `Mod+Shift+]`), and `?` means `Shift+/`. Keys typed into an IME composition are ignored, and hosts can block bindings with `keymap.setGate`. The keyboard-shortcuts, shape-group and export plugins now register `Mod+…` instead of `Ctrl+…`, so they keep answering to Cmd on macOS.
  
  Behavior change: two plugins that register the same shortcut no longer overwrite each other (the later one used to win silently); both stay registered and the ranking above decides. Fixes: tool shortcuts now ignore Shift chords, so `Shift+S` (shuffle deck) no longer switches to the sticky-note tool; unregistering a shortcut that another registration with the same combo had replaced no longer removes the newer one.
  
  Settings UIs: bindings carry `customizable` (false = viewers can't rebind), `enabled()` (grey out an operation that can't run now, without changing who gets the key) and `order`, and a binding without `onPress` is listed only (shown and checked for overlaps while something else handles the key). `keymap.setOverrides` replaces all rebindings at once. `bindKeymapStorage(keymap, storage)` keeps the viewer's rebindings in a host-chosen `KeymapStorage` (`localStorageKeymapStorage` for localStorage, following other tabs). Headless helpers for key-settings panels and cheat sheets: `formatCombo` / `formatKeyCode` / `formatBindingKey` (⌃⌥⇧⌘ on macOS), `comboFromKeyEvent` (stores the accelerator as `mod`), `isReservedCombo`, `bindingsUsingKey`, `assignKey` (optionally taking the key from other bindings) and `unassignKey`.

## 4.23.0

### Minor Changes

- 55459fd: Add ground decals: a board-wide registry of things painted ONTO the ground surface (a course, a road, a marking). `groundDecals(services)` returns the registry, providing it on first use so painters and renderers can come in any order (`groundDecalService` is the handle). A decal is `{ paint(ctx, { rect, pxPerUnit, view }), bounds?(), views?: ("flat" | "3d")[], order? }`, painted in world units. `set` / `remove` / `invalidate(id, rect?)` record what changed, and renderers repaint only the tiles a change touches (`changedSince(version, view, rect)`).

## 4.22.0

### Minor Changes

- 9ffa649: Raise the 3D view's camera with the ground. Mode 7's `Camera` gets `height` (world units, default 0; `setHeight`): everything is drawn that much lower, so ground at that height shows where the flat board would. Hold Space / Shift in the 3D view to move the camera up / down (`heightKeys`, `heightSpeed`, rebindable via `setHeightKeys`). In shared, `View3dCamera.heightPx` and the optional `View3dApi.setCameraHeight` carry it; `getRenderedCamera().heightPx`, `projectToGround` / `unprojectFromGround` (now with a `z`) and the elevation mesh honor it. The character's follow camera sets it to the ground under the feet (eased), so walking up a high mountain no longer leaves the view.

## 4.21.0

### Minor Changes

- abc7f44: 3D shapes can now collide with the character. A shape's `x-shape-3d` takes `collision`: `"none"` (default), `"solid"` (a wall) or `"platform"` (a box's top that can be stepped or jumped onto); a stood-up shape blocks along its bottom edge (fixed facing) or at a small disc at its foot (camera facing), a floating one never collides. The shape-3d plugin answers the new shared `solidHeightService` from a grid index of all shapes, and the character combines it with the ground height: walls block (sliding along them), tops are stood on, and moves are checked in short stretches (`sweepToGround`) so a fast move can't skip a thin wall. Collision applies in 2D too unless the new `collisionIn3dOnly` limit is set. Both settings are in the HUD.

## 4.20.0

### Minor Changes

- df6edda: Shapes can now stand up out of the ground in Mode 7. The new `@edv4h/usketch-plugin-shape-3d` draws shapes holding `x-shape-3d` parameters (`mode: "stand"`, facing the camera or along their bottom edge, on the terrain, with a shadow) folded up in pure CSS 3D while the 3D view is on, and rising / settling with its transition; the flat board, export and editing are unchanged. Set it from the HUD group "3D（選択中の Shape）" or `getShape3dApi(app.services)`.
  
  Supporting pieces: shared gains `view3dService` (how 3D the board is shown, plus the drawn camera), which Mode 7 now provides; Mode 7 tilts the `shape-3d` layer with depth by default; the DOM renderer exports `ShapeContent` and skips shapes named by the `renderer:hide-shapes` event.

## 4.19.0

### Minor Changes

- 2fa13a5: 矢印図形に `direction`（right / left / up / down）を追加し、ドラッグで作成するときにドラッグ方向から向きを自動で決めるようにした。矢じりの長さを太さ基準（`min(太さ × 0.8, 長さ)`）にして、リサイズしても軸だけが伸び縮みするようにした。`ShapeDefinition.flip` を追加し、リサイズで bounds が反転したときに呼ぶ（軸は図形のローカル座標。複数選択で回転した図形には `toLocalFlipAxes` で近い軸に読み替えて渡す）。矢印は自分の軸方向に反転したときに向きを入れ替える。リサイズを cancel したときに `flip` が足したフィールドも元に戻すようにした。
  
  **見た目の変更**: 既存の矢印も矢じりの長さが新しい計算になる。120×60 は従来と同じだが、横長の矢印（例: 300×60）は矢じりが短くなり、縦長の矢印（例: 40×100）は軸がなくなって三角形になる。
- 2fe644e: テキストに Figma 風の自動幅を追加。新規テキストは入力に合わせて横に広がり（折り返しなし）、左右・四隅のハンドルで幅を変えると固定幅（折り返し）に切り替わる。左右ハンドルのダブルクリックで自動幅に戻り内容にフィットする。`ShapeDefinition.onHandleDoubleClick`、編集コントローラの `fitOnInput` / `cancelPendingClick` を追加。 IME 変換中も未確定文字に合わせて幅を広げる（`TEXT_PREVIEW_EVENT`）。
  
  - 複数選択のリサイズでも幅が変われば固定幅に切り替える（text に `applyBounds` を追加）
  - 子をレイアウトするコンテナ（グリッド等）の中では、入力時に幅を争わず固定幅に切り替える
  - 2px 未満の横ハンドル操作（ダブルクリック時の手ぶれ等）では幅も自動幅も変えない
  - 回転したテキストは入力で大きさが変わっても左上の角を保つ
  - `fitOnInput` に適用予定の高さ（`next.height`）を渡し、`fitOnInput` が変えたフィールドはすべて編集の Undo 1 手に含める
  
  AI / MCP 経由で作るテキストは固定幅のまま（#1210）。

## 4.18.0

### Minor Changes

- 8cb3482: map のセルに高さを追加。地形タイプから段（水 0 / 陸 1 / 岩 2 / 山 3 / 雪 4）を自動で決め、Mode 7 では段差を崖として立体表示する。キャラクターは「登れる段差」より高い崖を登れない（降りるのは自由）。高さは共有の `groundHeightService` で公開し、`getMapApi().getHeightAt()` でも取得できる。

### Patch Changes

- 1962032: refactor(connector-anchor): `findShapeAtPoint` のコンテナ判定を `frame` / `group` の型名ハードコードから `ShapeDefinition.container` 宣言（`isShapeContainer`）に置き換え。`container` を宣言する他の図形（例: voice-notes の voice-frame）も、コネクタの接続先判定で中の図形より後回しにされるようになる。`isShapeContainer` は `container` だけを持つ定義も受け取れるよう引数型を `Pick<ShapeDefinition, "container">` に広げた（後方互換）。

## 4.17.0

### Minor Changes

- dc5d8d1: `ToolDefinition` に任意の表示メタ `label` / `iconKey` / `meta` を追加 (#1019)

## 4.16.0

### Minor Changes

- bfba838: feat(store): `ShapeData.lockScope: "self"` を追加。`"self"` のロックは子孫へ伝播しない (フレームだけロック)。`createSetLockedCommand` に `scope` 引数を追加。

## 4.15.0

### Minor Changes

- 38ca865: `exportRegion` / `buildRegionSvg` can now include background layers (grid / dots) in the export (#1117).
  - `@edv4h/usketch-shared`: `Layer.renderExportBackground(ctx)` (optional). It returns board-coordinate SVG for a region export, or `null` while the background is hidden. New type: `LayerExportBackgroundContext` (`rect`, `zoom`, `idPrefix`).
  - `@edv4h/usketch-plugin-export`: new `ExportRegionOptions` fields:
    - `includeBackgroundLayers` (default `false`; when false the output is unchanged).
    - `layers` (pass `app.layers`; required when `includeBackgroundLayers` is true).
    - `backgroundZoom` (default `1` = draw as at 100%; pass the capture-time `viewport.zoom` to match the screen).
    - Background layers are drawn in ascending `order`, above `background` and below the shapes.
  - `@edv4h/usketch-plugin-bg-grid` / `@edv4h/usketch-plugin-bg-dots`: implement `renderExportBackground`. They also export `renderGridExportBackground` / `renderDotsExportBackground`. Grid spacing and dot positions stay fixed in board units; only the grid line width (1 screen px = `1 / zoom` board units) depends on `backgroundZoom`.

- b71dd10: `exportRegion` / `buildRegionSvg` を拡張。`onShapeError`（シェイプ単位の失敗を skip / プレースホルダーにして全体を失敗させない）、`renderShape` と `ShapeDefinition.renderForExport`（書き出し専用の描画）、`loadAdditionalAsset`（Satori の追加フォント読み込み）を追加。

## 4.14.0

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

## 4.13.0

### Minor Changes

- 85b766e: feat(store): ビューポート制約フック＋汎用スクロール範囲（描画制限）ヘルパー
  - 全 viewport 変更が通る単一経路 commitViewport に制約関数を適用する
    `BoardStore.setViewportConstraint((vp)=>vp)` / `getViewportConstraint()` を追加
    （setViewport/panBy/zoomTo/animate すべてコミット時に制約を通るので、保存 viewport が
    制約に反しない＝後追いクランプの競合が無い）。型 ViewportConstraint。
  - 汎用の「描画制限」ヘルパーを追加: `clampViewportToBounds(vp, bounds, viewportSize)`（純関数）と
    `boundsConstraint({ getBounds, getViewportSize })`（ViewportConstraint 生成）。任意のプラグイン/
    ホストが `store.setViewportConstraint(boundsConstraint({...}))` でスクロール範囲を設定できる。

## 4.12.0

### Minor Changes

- 102a284: canvas-engine: タッチ（マルチポインタ）ジェスチャ対応 (#1004)。

  `Canvas` が 2 本指を `pointerId` で追跡し、**ピンチ＝ズーム / 2 本指ドラッグ＝パン**を `store.zoomTo`（中点中心・距離比）/ `store.panBy`（中点移動）で viewport に反映（wheel と同じ経路・クランプ共有）。ジェスチャ中はツールへの配送を抑止し、全指が離れるまで再開しない。単一タッチは「移動 or タップ確定まで pending」にして 2 本目の指が来ても描画/選択が誤発火しない。Safari の `gesturestart`/`gesturechange` は握り潰しから**ズーム変換**へ置換（ブラウザ標準ズームの抑止は維持）。
  - **`CanvasPointerEvent`** に `pointerId?` / `pointerType?` を追加（optional・後方互換）。ツールがタッチ/ペン/マウスを区別可能に。
  - **`Canvas`** に `touchGestures?: boolean` prop（既定 `true`）。マウス/ペン/wheel の既存挙動は不変（touch のみ新経路）。ジェスチャ中は `canvas:gesture` イベントを emit。
  - ジェスチャ計算 `gestureStep` / `pointerDistance` / `pointerMidpoint` を純関数として公開・ユニットテスト。

## 4.11.0

### Minor Changes

- 5e301c0: shared: `defineService` — 型付きサービスハンドルで `ctx.services` / `app.services` を扱う

  プラグインが「ホスト向けの操作 API」を HUD 非依存で公開するための標準シーム。`defineService<T>(key)`
  が `ServiceHandle<T>`（`key` ＋型付き `provide`/`get`/`has`）を返す。provider と consumer が
  key・型でズレず、`ctx.services`（plugin）と `app.services`（host）は同一 registry なので同じ
  アクセサで両方に使える。プラグイン不在時は `get` が `undefined`（optional 扱い）。

  用途は docs/plugin-system-design.md を参照（操作ロジックは HUD クロージャに埋めず純関数化し、
  ホスト向けは `defineService` で公開する規約）。

## 4.10.0

### Minor Changes

- 9747462: レイヤー登録に衝突回避オプション `avoidCollision` を追加

  プラグインは他プラグインが使う `order` 値を認知できず衝突しがち（現状 `84`/`85`/`90` などで重複多数）。`avoidCollision: true` を指定すると、`order` を「希望値」として扱い、既に同じ実効orderが埋まっていれば空きスロットまで押し上げて一意な順序を割り当てる（開発サーバーのポート確保方式）。押し上げ幅は `collisionStep` で指定可能（既定は帯内に留まる微小値、`1` で整数ポート方式）。未指定レイヤーの挙動は不変。

## 4.9.0

### Minor Changes

- bba174a: 回転まわりの選択 UI を修正。
  - **複数選択したシェイプを回転できるようにした**。従来は回転ハンドルの検出が単一選択限定で、複数選択（グループ化していない選択）は回転できなかった。複数選択のバウンディングボックスの角外側に回転ゾーンを追加し、選択中の全シェイプを共通中心まわりに剛体回転する `startMultiRotateSession` を追加（コネクタは端点回転、undo/redo 対応）。ホバー時は回転カーソルも出る。
  - **図形のコネクタ・アンカーハンドル（上下左右）が図形の回転に追従するようにした**。従来は回転した図形でもアンカー（コネクタの始点/接続点）が軸平行の辺の中点に出ていて、辺から外れていた。`getAnchorPoint` / `clampToShapeEdge` を回転対応にし（ローカル座標で計算 → 中心まわりに回転して world 座標へ）、選択時の外側オフセットも辺の法線方向へ回すようにした。これで回転済み図形からも正しい辺の位置でコネクタを繋げられる。
  - **グループ回転でコネクタが崩れる不具合を修正**。コネクタは形状を端点（絶対座標）で定義するため、グループ回転で `rotation` を焼き込むと二重変換で線・ハンドルが崩れていた。`ShapeDefinition.rotate` フック（`move` と対）を追加し、コネクタは端点を回して `rotation` は据え置く（`rotateConnector`）。
  - **回転ハンドルのカーソルを角ごとの回転アイコンにした**。従来は全ての角で `grab` 固定だったが、掴んだ角（ne/se/sw/nw）＋シェイプの現在回転角に合わせた回転カーソル（150°円弧＋接線方向ダブル矢じりの SVG data URI）を表示する。`tool-helpers` に `getRotationCursor(corner, rotationDeg)` を追加し、`findRotationHandleAtScreenPoint` はどの角かも返すようになった。

## 4.8.0

### Minor Changes

- 6c6702b: ロジック起点のビューポート移動（ズーム変更・特定位置へのジャンプ・zoom-to-fit）をスムーズにアニメーションさせ、デフォルト ON にした。連続的なインタラクション（ホイールズーム・ドラッグパン・ミニマップドラッグ）は従来どおり即時。
  - store: `animateViewportTo(target, opts?)` を追加（rAF による eased 補間、`prefers-reduced-motion`・rAF 不在・無効時は即時フォールバック、割り込みは即時系メソッドが cancel）。`fitToBounds` は既定でアニメ化。`createBoardStore({ viewportAnimation })` と `setViewportAnimation` / `getViewportAnimation` で enabled/duration/easing を調整可能（既定: 有効・350ms・ease-in-out-cubic）。
  - shared: 各プラグインが個別実装していたジャンプ計算を共通 helper `centerOnWorld` / `zoomBy` / `zoomToLevel` / `fitContent` / `screenCenterWorld` / `getScreenSize` に集約（すべて既定でアニメ）。
  - keyboard-shortcuts / tool-vim / whistle / follow-me / debug-hud を共通 helper に移行。follow-me は追従の応答性のため短めのアニメ（180ms）。

## 4.7.0

### Minor Changes

- 359d732: ショートカット基盤を拡張（後方互換）。
  - combo に `Mod` トークンを追加。プラットフォームのアクセラレータ（macOS=Cmd / その他=Ctrl）に正規化されるため、`Mod+Z` の 1 定義で Cmd+Z・Ctrl+Z 両対応になる。
  - `ShortcutRegistry.register(combo, callback, meta?)` にメタデータ（`label` / `category`）を追加。
  - `ShortcutRegistry.list()` を追加。登録済みショートカット（combo + meta）を返し、ホスト側でチートシートや設定 UI を組めるようにする。
  - コアの Undo/Redo を `Mod+Z` / `Mod+Shift+Z` へ移行（メタ付き）。

## 4.6.0

### Minor Changes

- a2cf227: Debug/Control HUD をプラグイン自動判定＋宣言的コントロール基盤にリファクタ（基盤のみ。GPU/Sync/Members/Board-meta のハードコード除去は後続）。
  - **プラグイン属性付け（自動判定）**: `createApp` が各プラグインに scoped context を渡し、`ctx.actions` / 新設 `ctx.hud` への登録に **所有プラグイン id を透過的に付与**（プラグイン側の変更不要）。`ActionRegistry.getOrdered()` が `pluginId` を返すように拡張。
  - **`ctx.hud`（新設 `HudRegistry`）**: プラグインが宣言的に HUD へ貢献する口。
    - `registerSettings(descriptor)` — **ライブ双方向 settings**（`fields`＋`get/set/subscribe`）。スライダー等が現在値を追従し即反映。
    - `registerPanel(panel)` — 任意 React のカスタムパネル（テレメトリ/独自 UI 用）。
  - **`ctx.plugins`（`PluginInfoRegistry`）**: アクティブなプラグインの `{id,name}` 読み取りビュー。
  - **HUD 描画**: Controls を**プラグインごとのセクション**に再編。各プラグイン配下に settings（ライブ）＋actions＋カスタムパネルを集約し、`action.group` はサブ見出しへ（複数プラグインが同一 group を共有していた重複帰属を解消）。
  - 既存の `ctx.actions.register` は無変更＝全既存プラグイン互換（プラグイン単位で自動整列される）。
  - app の viewport-LOD コントロールを `ctx.hud.registerSettings` へ移行（ライブスライダー化）。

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

## 4.5.0

### Minor Changes

- 8c1df08: Debug HUD をプラグイン操作の**汎用コントロール面**に昇格。ホストアプリに専用 UI を足さなくても、プラグイン操作を HUD だけで駆動できる。
  - **Action レジストリ新設**（`@edv4h/usketch-shared` / `@edv4h/usketch-core`）: `PluginContext.actions` / `AppInstance.actions` を追加。プラグインが `ctx.actions.register({ id, label, group?, icon?, params?, run, isActive?, isEnabled? })` で操作を宣言でき、`tools`/`shapes` と同じく `getAll()`/`getOrdered()` で列挙可能・`subscribe` で変更通知。`ActionParam` は `string|number|boolean|color|enum`。
  - **Debug HUD**（`@edv4h/usketch-plugin-debug-hud`）: 新「Controls」パネルを追加。Tool palette（`tools.getOrdered()` → `setActiveToolId`）、Actions（レジストリからボタン/パラメータフォームを自動生成）、任意イベント emit コンソール（未移行操作のフォールバック）、既定スタイル編集 / Clear canvas。DEV 限定を解除し本番でも `` ` `` でトグル可能に。
  - **主要プラグインを Action 登録に移行**: freedraw（ペン種/色/太さ/消しゴム）・snap（On/Off）・bg-grid（背景 grid/dots/none）・card（card-type 選択、選択カードの flip/手札、選択デッキの draw/shuffle）・sticky（色）。挙動は既存イベントを emit するだけで不変。

  残り（wireframe/domain/basic-shape のサブタイプ、connector のプロパティ）は同一パターンで追随予定。既存 Demo UI は撤去せず共存。

- 1b75eb1: 新規: Markdown → 複数 shape 変換プラグイン `usketch-plugin-markdown-to-shape` + 変換レジストリ。
  - **shared / core**: `PluginContext`（と `AppInstance`）に `markdownConverters` レジストリを追加（`createMarkdownConverterRegistry`）。`MarkdownConverter { nodeTypes/match, order?, convert(node,ctx) → MarkdownShapeSpec[] }` を型で提供。解決は type/match フィルタ → order 最大 → 後勝ち。mdast 非依存の `MarkdownNode` 型で shared を汚さない。
  - **markdown-to-shape プラグイン**: `remark-parse + remark-gfm` で source を mdast にし、top-level ブロックごとに登録 converter（無ければ **`markdown` shape へフォールバック**＝生ソースを slice して保持）で shape 化、縦フローで配置し 1 undo で置換。Control HUD の Action「🧩 Markdown を図形に分解」（markdown 単一選択時のみ）。他の shape プラグインに一切依存しない（IoC：変換先が自分を登録）。
  - **mermaid フローチャート分解**: `mermaid` の `graph`/`flowchart` を **rectangle + text ノード + connector** の編集可能な native 図に分解（`createMermaidFlowchartConverter`）。自前パーサ + `@dagrejs/dagre` レイアウト（同期）で、`ctx.origin` から絶対配置・connector は node id で接続（=移動に追従）。非 flowchart / パース失敗は markdown shape にフォールバック。
  - **MarkdownShapeSpec に `id`/`x`/`y`、MarkdownConverterContext に `origin`** を追加。converter は「単発 spec」も「自前レイアウトのサブグラフ（自 id・絶対座標）」も返せる（orchestrator が枠に積む）。
  - **apps/web**: heading/paragraph/list/blockquote → text、mermaid → 図分解の adapters を `ctx.markdownConverters` に登録（table/code は markdown フォールバック）。プラグインは shape を import せず、app 側 adapter が橋渡し。

  将来 code/table 等の native shape を足す際は converter を登録するだけで良く、プラグイン本体の改変は不要。

- c7ff8d9: プラグイン間拡張点を汎用サービススロット化。`PluginContext` から機能専用の `markdownConverters` フィールドを削除し、代わりに汎用の `services`（`ServiceRegistry`: `provide`/`get`/`has`）を追加。Markdown→shape 変換レジストリは core から `usketch-plugin-markdown-to-shape` へ移動し、同プラグインが `ctx.services` に `markdown-converters` キーで provide して own するようになった。カーネル契約（core）が単一機能の関心を持たなくなり、今後の拡張点（export/import 等）も同じスロットに載せられる。

  BREAKING: `ctx.markdownConverters` を使っていたコードは `getMarkdownConverters(ctx)`（`@edv4h/usketch-plugin-markdown-to-shape` からエクスポート）に置き換える。provide 側（プラグイン）は consumer より先に setup される必要がある。

## 4.4.0

### Minor Changes

- a7b3e78: hover 中の shape を選択インジケータ層から参照できるようにした（#664）。selection と同じ仕組みで、カスタム `SelectionForeground` が shape 種別ごとに hover インジケータを差し替えられる。
  - `LayerRenderContext.hoveredShapeId: string | null` を追加（`selection` の hover 版）。
  - `BoardStore` に `getHoveredShapeId()` / `setHoveredShapeId()` を追加（UI シグナルとして store が単一の真実源で保持。`subscribe` で購読可能）。
  - `usketch-plugin-tool-select` は hover をプラグイン内部の module state ではなく store に書き込むようにし（`hover-state.ts` を撤去）、canvas-engine が `LayerRenderContext` に載せる。hover を追跡しないツールでは `null`。
  - hover 変更は主 subscribe チャネルに載るが、`useSyncExternalStore` のセレクタ等価判定により selection/shapes の購読者は再描画されない。

## 4.3.0

### Minor Changes

- 05b6e0b: 任意 shape に貼り付いて追従する「アタッチ可能な子」shape をネイティブ対応（#660）。container 機構（親側 opt-in）の逆方向として、child 側で opt-in する `attachable` 宣言を追加。付箋・カードなど非コンテナ shape にも乗せると貼り付き、親移動に追従する。bespoke なドラッグ乗っ取りが不要になり、素の select tool 由来の選択・リサイズ・回転を保てる。
  - `@edv4h/usketch-shared`: `ShapeDefinition.attachable?: { toAny?, follow?, hitTest? }` を追加（`container` と対になる child 側宣言。各値は `boolean | ((data) => boolean)` 述語形）。評価ヘルパー `isAttachable` / `isAttachableFollow` / `getAttachableHitTest` / `attachableAcceptsTarget` を追加。
  - `@edv4h/usketch-tool-helpers`: `collectSelectionWithDescendants` を拡張し、親が非コンテナでも `attachable.follow` を宣言した子は親移動に追従（native move-follow の child 側 opt-in、プラグイン不要）。attachable shape が無いボードでは挙動・コスト共に従来と同一。
  - `@edv4h/usketch-store`: child 主導の reactive attach util `createAttachableAttacher` を追加（`shapes:move-end` を購読し、`hitTest`（center/contain）と `toAny` フィルタで front-most な対象に parentId を付与/解除、循環ガード・undo 対応）。`createContainmentAttacher` は不変。
  - `@edv4h/usketch-plugin-container`: `createAttachablePlugin()` を追加（同 subsystem のため専用パッケージではなく本プラグインから export）。`attachable` を宣言した shape の attach-on-drop を `createAttachableAttacher` で駆動する独立プラグイン（`createContainerPlugin` とは別に register 可能）。follow はプラグイン無しでも native に効き、attach を使うアプリがこの `createAttachablePlugin()` を register する。

## 4.2.0

### Minor Changes

- 8d341b3: コンテナ機構を type 文字列のハードコードからフラグ駆動に開放し、独自コンテナ型シェイプを可能にした（#647）。
  - `@edv4h/usketch-shared`: `ShapeDefinition.container?: { enabled?, selectableChildren?, autoAttach?, layout? }` を追加（各値は `resizable` 同様の `boolean | ((data) => boolean)` 述語形）。評価ヘルパー `isShapeContainer` / `hasSelectableChildren` / `isContainerAutoAttach` / `getContainerLayout` を追加。
  - `@edv4h/usketch-tool-helpers`: `findShapeAtPoint` / marquee / descendant collection の `frame`/`island`/`group` 型ハードコードを撤廃し、`container` フラグ駆動に。frame/island 相当の子は個別選択、group 相当は親ごと選択。
  - `@edv4h/usketch-store`: 汎用 `createContainmentAttacher`（重なりで parentId 付与/解除、循環ガード、undo 対応）を追加。`createCollisionWatcher` に `isContainer` 述語オプションを追加。
  - `@edv4h/usketch-plugin-snap`: `SnapSettings.excludeTargets`（`snap:configure` 経由）を追加。該当シェイプは吸着先候補からも被スナップからも除外。
  - `@edv4h/usketch-plugin-container`（新規）: `container` 定義を持つシェイプのアタッチ・整列（`container.layout`、`stackLayout`/`gridLayout` 同梱）・スナップ除外を `onMutation`/イベントで駆動。
  - `@edv4h/usketch-plugin-shape-frame`: `container: { selectableChildren: true, autoAttach: true }` を付与し、独自の `autoReparent` を撤去して container プラグインの共有アタッチャに一本化。
  - `@edv4h/usketch-plugin-shape-group` / `@edv4h/usketch-plugin-shape-island`: `container` を付与（後方互換。group は selectableChildren なし＝従来の親ごと選択、island は selectableChildren あり）。

## 4.1.0

### Minor Changes

- 3e53816: カード / デッキをリサイズ不可（サイズ固定）にできるオプションを追加（#626）。
  - `@edv4h/usketch-plugin-shape-card`:
    - `createCardPlugin({ resizable?: boolean })` — プラグイン全体の既定（既定 `true`）。
    - `CardTypeDefinition.resizable?: boolean` — card-type 単位の指定（プラグイン全体より優先）。「value カードは固定、トランプは可変」のような出し分けが可能。
    - 指定時、`card` / `card-deck` の `ShapeDefinition.resizable` に per-instance で反映される。利用側で `resize` / `applyBounds` を no-op に差し替えるハックが不要になる。
  - `@edv4h/usketch-shared`: `ShapeDefinition.resizable` が `boolean` に加えて述語 `(data) => boolean` を受け付けるようになり、単一 shape type でもインスタンスごとにリサイズ可否を変えられる（後方互換）。判定を一本化する `isShapeResizable(def, shape)` を追加・エクスポート。
  - `@edv4h/usketch-tool-helpers` / `@edv4h/usketch-plugin-tool-select`: リサイズハンドルの当たり判定・カーソル・選択オーバーレイのハンドル表示が `isShapeResizable` 経由で述語形式を尊重するように更新。

## 4.0.0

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

## 3.0.0

### Major Changes

- ee6fc3e: **BREAKING**: Plugin lifecycle reworked for React StrictMode safety. Fixes #609.

  `UsketchPlugin.setup(ctx)` now returns the teardown function directly; the `teardown` property on `UsketchPlugin` has been removed. All plugins that previously exported a module-level singleton object (e.g. `selectToolPlugin`, `panToolPlugin`, `gridBgPlugin`) are now factory functions (`createSelectToolPlugin()`, `createPanToolPlugin()`, `createGridBgPlugin()`). Each `createApp` call now owns its own plugin instance and teardown closure, so a second mount cannot overwrite the first's cleanup state.

  `createApp` collects per-instance teardowns and runs them in LIFO order on `destroy()`. `destroy()` is idempotent — repeated calls are no-ops. If a later plugin's `setup` throws, the teardowns collected so far roll back in LIFO order.

  **Migration**:
  1. Replace singleton imports with factory calls at the call site:

     ```diff
     - import { selectToolPlugin, panToolPlugin, gridBgPlugin } from "@edv4h/usketch-plugin-...";
     + import { createSelectToolPlugin, createPanToolPlugin, createGridBgPlugin } from "@edv4h/usketch-plugin-...";

       const app = await createApp({
         store,
     -   plugins: [selectToolPlugin, panToolPlugin, gridBgPlugin],
     +   plugins: [createSelectToolPlugin(), createPanToolPlugin(), createGridBgPlugin()],
       });
     ```

  2. When authoring a custom plugin, return the cleanup from `setup` instead of assigning it to `this.teardown`:
     ```diff
       setup(ctx) {
         const off = ctx.events.on("…", handler);
     -   (this as UsketchPlugin).teardown = () => off();
     +   return () => off();
       },
     - teardown() { … },
     ```
  3. Build plugin arrays inside `useEffect` (or any per-mount scope), not at module level — even with factory functions, sharing a single instance across mounts undoes StrictMode safety.

  Plugins that already shipped as `createXxxPlugin()` (e.g. `createDomRendererPlugin`, `createPresenceCursorPlugin`) keep their factory names; only the `teardown` property has moved to the `setup` return value.

## 2.0.0

### Major Changes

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

### Minor Changes

- 5766fa8: Fix severe FPS drop while dragging shapes when `debug-hud` is enabled.
  - `@edv4h/usketch-plugin-debug-hud` now coalesces event-log notifications via `requestAnimationFrame`, so a burst of `shape:updated` events during a drag triggers at most one HUD re-render per frame. The capture path is also gated on HUD visibility: while the HUD is hidden, the monkey-patched `emit` short-circuits to a single boolean read and pushes nothing into the logger.
  - `@edv4h/usketch-core` / `@edv4h/usketch-shared`: `EventBus` gains `pause()`, `resume()`, and `isPaused()`. `emit()` becomes a no-op while paused; `on()`/`off()` keep working so subscribers registered during a paused window receive events after resume. Provided as a general-purpose hook for callers that need to suspend delivery during hot paths.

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

- 9b64581: Add `diffShape` / `bidiffShape` utilities to `@edv4h/usketch-shared` and migrate `tool-select` to use them.

  These helpers compute the field-level diff between two shapes of the same type without knowing the concrete shape type at compile time — the dynamic field iteration that `tool-select` needs for resize undo/redo. The `Record<string, unknown>` cast required to iterate `ShapeData` fields is now encapsulated in the utility, so the type escape is confined to one place instead of being repeated at every call site.

  Follow-up to #582 / #575 — eliminates the three local `as unknown as Record<string, unknown>` casts that the `[key: \`x-${string}\`]: unknown`index signature change introduced in`tool-select`.

- dcc2c10: ShapeDefinition に shape 自身を AI / 認識 / debug 用に表現する optional な
  拡張ポイント API を追加した。これまで `ai-agent` / `ai-copilot` / `ai-recognize`
  / `debug-hud` が shape 固有フィールド (`text`, `points`, `src`, `cornerRadius`
  等) を読むために使っていた inline cast を、shape プラグイン側の自己宣言に
  置き換える。

  新 API (`packages/shared` の `ShapeDefinition`):
  - `serializeForAi?(shape, ctx?) => Record<string, unknown>` — LLM プロンプト
    埋め込み向けのフラットな表現。慣習として `text: string` は人間可読 label、
    `pointCount: number` は頂点数として cross-shape に解釈される。
  - `serializeForRecognition?(shape, ctx?) => unknown` — 手書き / OCR 認識用
    表現。戻り値は `unknown` で、認識対象外なら `null`。呼び出し側 (ai-recognize)
    が `isRecognitionStroke` / `isRecognitionImage` で形を確認する。これにより
    shape プラグインが ai-recognize ドメイン型を import せずに済む。
  - `debugFields?(shape) => Record<string, unknown>` — debug HUD shapes panel
    用の人間可読フィールドマップ。`serializeForAi` と違い圧縮しない。

  実装した shape プラグインと対応する method:

  | Plugin                    | serializeForAi                                            | serializeForRecognition | debugFields                                     |
  | ------------------------- | --------------------------------------------------------- | ----------------------- | ----------------------------------------------- |
  | `shape-freedraw`          | ✅ pointCount                                             | ✅ stroke               | ✅ pointCount/firstPoint/lastPoint              |
  | `shape-text`              | ✅ text/fontSize                                          | — (null)                | ✅ text/fontSize/fontFamily/isEditing           |
  | `shape-image`             | ✅ srcKind/srcLength/srcOrigin (summary, base64 直送回避) | ✅ image                | ✅ src                                          |
  | `shape-basic` (rectangle) | ✅ cornerRadius                                           | —                       | ✅ cornerRadius                                 |
  | `shape-sticky`            | ✅ text/stickyColor                                       | —                       | ✅ text/fontSize/stickyColor/isEditing          |
  | `shape-connector`         | —                                                         | —                       | ✅ sourceId/targetId/anchors/arrowHead/pathType |

  汎用プラグイン側の切替:
  - `ai-agent/canvas-serializer.ts`: `serializeShape` と `findNearbyLabels` を
    registry 経由 (`registry.get(type).serializeForAi(...)`) に書き換え。
    `(shape as { text? }).text` 等の cast を削除。
  - `ai-copilot/plugin.tsx`: 「直近 10 shape の text を LLM に送る」処理を
    serializeForAi 経由に。書き込み側の cast (suggestion → ShapeData) は
    別軸の課題として OOS で残置。
  - `ai-recognize`: 新規 `contract.ts` に `RecognitionStroke` / `RecognitionImage`
    型と type guard を追加。シリアライザは `stroke-serializer.ts` に改名
    (関数 `serializeStrokesForRecognition`) して registry + type guard 経由に
    切替。
  - `debug-hud/panels/shapes-panel.tsx`: `debugFields` 実装 shape はそれを使い、
    未実装 shape は `KNOWN_KEYS` 補集合で fallback。`KNOWN_KEYS` は常時表示用の
    8 キー (id / type / x / y / width / height / style / rotation) のままで、
    `meta` / `parentId` / `zIndex` / `createdAt` / `updatedAt` は fallback の
    custom セクションに表示される。`x-*` 拡張は startsWith で補集合から除外。

  排除した cast: 9 箇所 (5 ファイル)。書き込み側の `ai-copilot:67,70` は
  `applySuggestion?(partial) => Partial<ShapeData>` のような対称 API として
  別 issue で扱う予定。

  Closes #584.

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
