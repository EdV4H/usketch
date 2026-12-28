# @edv4h/usketch-gpu3d-renderer

## 0.1.12

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-css3d-renderer@0.1.11

## 0.1.11

### Patch Changes

- 0798f6a: 基本図形の線（`line`）を作り直し、矢印の線を描けるようにした。
  
  - 線は押した点から離した点へ、どの向きにも引ける（今までは左上→右下だけ）。水平・垂直の線も引ける。Shift で 15° 刻み。
  - ピッカーに「Arrow」（矢じり付きの線。Shape の type は `line`）を足した。今までの太い矢印は「Block arrow」に名前を変えた（type は `arrow` のまま）。`BasicShapeSubtype.shapeType` で、ピッカーの項目と描く Shape の type を分けられる。
  - `LineShapeData` に optional の `lineDirection`（始点→終点の向き）/ `arrowHead` / `lineStyle` を足した。点は保存せず box の対角を端点にするので、移動・整列・フレームの追従はそのまま動く。既存の線（`lineDirection` なし）は今までどおり左上→右下。
  - 線を 1 本選ぶと箱のハンドルの代わりに両端のハンドルが出て、ドラッグで端を動かせる（Shift で 15° 刻み）。HUD の「Line」に矢じり・線種の操作を足した。
  - 操作は純関数（`setLineArrowHead` / `setLineStyle` / `setLineEnd` / `moveLineEnd` など）として export し、`getBasicLineApi(ctx.services)` でサービスとしても公開した。
  - GPU 3D レンダラーが幅か高さが 0 の Shape（水平・垂直の線やコネクタ）を描かずに飛ばしていたのを直した。

## 0.1.10

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-css3d-renderer@0.1.10

## 0.1.9

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-css3d-renderer@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-css3d-renderer@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-css3d-renderer@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-css3d-renderer@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-css3d-renderer@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-css3d-renderer@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-css3d-renderer@0.1.3

## 0.1.2

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-css3d-renderer@0.1.2

## 0.1.1

### Patch Changes

- db5c6f9: Shape の面の置き方をコアの `shapeView3dFaces` に移しました（ポインターの当たりと同じ置き方になります）。見た目は変わりません。
- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-css3d-renderer@0.1.1

## 0.1.0

### Minor Changes

- 8fd9bfa: GPU 3D レンダラー（実験中）で、Shape より上の 3D の層（キャラ、選択枠、カーソルなど）が見えるようになりました（3D 標準対応 P6g-3、#1304）。
  
  - それらの層は DOM のまま、CSS 3D レンダラーと同じ傾きでキャンバスの上に重ねます。どの層を重ね、どの層をキャンバスに描くかは `splitView3dLayers` で決めます
  - 丘の陰にいるかを `view3dOcclusionService` で答えるので、キャラは陰で薄くなります（ほかの 3D レンダラーが先に答えていればそちらを使います）
  - CSS 3D レンダラーの CSS の作り方を使うため、`@edv4h/usketch-css3d-renderer` に依存するようになりました
- 458decc: 3D 表示を WebGL2 で描く GPU レンダラーを、実験として追加しました（3D 標準対応 P6g-1、#1304）。既定の描画（CSS 3D）は変わりません。
  
  - **gpu3d-renderer（新規・実験中）**: CSS 3D レンダラーの代わりに追加すると、地面（背景色とグリッド）と GPU で描くプラグインの絵を、深度バッファ付きの 1 枚のキャンバスに描きます。この版では Shape やキャラはまだ描きません
  - **shared**: どの 3D レンダラーでも同じ形で取れる `view3dRendererService`（`View3dRendererApi`）と、プラグインが GPU レンダラーのキャンバスに描くための描画フック `view3dGl` / `view3dGlService`（`View3dGlApi`・`View3dGlDrawable`）、深度の揃え方 `VIEW3D_DEPTH_GLSL` / `VIEW3D_DEPTH_RANGE_PX` を追加しました
  - **css3d-renderer**: `view3dRendererService` も提供します（`Css3dRendererApi` はその拡張）。もう 3D レンダラーがあるボードでは何もしません
  - **mode7**: 3D レンダラーを `view3dRendererService` から取ります（無ければ従来どおり CSS 3D レンダラーを探し、それも無ければ自分で用意）
  - **elevation**: GPU レンダラーが描いている間は、地形のメッシュを自分のキャンバスではなく GPU レンダラーのキャンバスに描きます
- 2724cca: GPU 3D レンダラー（実験中）がボードの Shape を描くようになりました（3D 標準対応 P6g-2a、#1304）。
  
  - Shape は DOM の絵を画像にして、地面の高さに平らに置きます（CSS 3D レンダラーと同じ位置・重なり順）。画像は Shape が変わったときだけ作り直し、できるまでは薄い四角で描きます。`createGpu3dRendererPlugin({ shapes: false })` で描かないこともできます
  - 地面のグリッドを、bg-grid と同じ線（`#e0e0e0`・半透明・平らな画面の 1px）で描くようにしました。地面そのものは塗らず、ボードの背景と空が線の間から見えます（CSS 3D と同じ見え方）
- d0635ab: 3D の Shape を GPU 3D レンダラー（実験中）でも立てて描くようになりました（3D 標準対応 P6g-2b、#1304）。CSS 3D の絵は変わりません。
  
  - **shared**: どの Shape をどう 3D で描くかの決め方を、2 つの 3D レンダラーで共通にしました。`selectView3dShapes` / `View3dShapeLimits` / `DEFAULT_VIEW3D_SHAPE_LIMITS` / `sanitizeView3dShapeLimits` / `GROUND_FLAT_VIEW3D` / `view3dShapeSourceService`（キーは css3d-renderer のまま）/ `declaredView3dShapeTypes` / `view3dShapeHeading` / `view3dShapeWallColor` / `lerpAngle` を追加
  - **css3d-renderer**: 上を使うようにしました。`selectShapes3d` / `Css3dShapeLimits` / `DEFAULT_CSS3D_SHAPE_LIMITS` / `GROUND_FLAT_PARAMS` / `css3dShapeSourceService` / `sanitizeCss3dShapeLimits` / `lerpAngle` / `wallColor` は shared の同じものの別名として残ります
  - **gpu3d-renderer**: 立てる・箱・浮かせるの Shape を、CSS 3D レンダラーと同じ位置・向き・高さで描きます。深度を持つので、地形や他の 3D の Shape と前後で隠し合います。影も描きます

### Patch Changes

- 711ee35: GPU 3D レンダラー（実験中）で、比べて見つかった 2 つのずれを直しました（3D 標準対応 P6c、#1304）。
  
  - **dom-renderer**: 3D 表示で画面の外まで見えている Shape を、簡略表示（LOD）ではなく普通に描くようにしました。間引く範囲・簡略にする範囲の広げ方を、`bg-grid:set-overscan` イベントに加えて描画コンテキストの `view3dOverscan` からも読みます。GPU 3D レンダラーで遠くの Shape が出なかったのはこのためです（CSS 3D レンダラーの見た目は変わりません）
  - **gpu3d-renderer**: Shape の中の画像を絵に入れるようにしました。ページが中身を読める画像（読み込み済みで、同じオリジンか CORS 付き）は `data:` URL にして入れます。読めない画像は今までどおり入りません。`imageDataUrl` を追加
- Updated dependencies [4a0ff52]
- Updated dependencies [8ff6829]
- Updated dependencies [1884f5a]
- Updated dependencies [d7ff62d]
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
  - @edv4h/usketch-css3d-renderer@0.1.0
