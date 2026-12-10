---
"@edv4h/usketch-plugin-shape-basic": minor
"@edv4h/usketch-gpu3d-renderer": patch
---

基本図形の線（`line`）を作り直し、矢印の線を描けるようにした。

- 線は押した点から離した点へ、どの向きにも引ける（今までは左上→右下だけ）。水平・垂直の線も引ける。Shift で 15° 刻み。
- ピッカーに「Arrow」（矢じり付きの線。Shape の type は `line`）を足した。今までの太い矢印は「Block arrow」に名前を変えた（type は `arrow` のまま）。`BasicShapeSubtype.shapeType` で、ピッカーの項目と描く Shape の type を分けられる。
- `LineShapeData` に optional の `lineDirection`（始点→終点の向き）/ `arrowHead` / `lineStyle` を足した。点は保存せず box の対角を端点にするので、移動・整列・フレームの追従はそのまま動く。既存の線（`lineDirection` なし）は今までどおり左上→右下。
- 線を 1 本選ぶと箱のハンドルの代わりに両端のハンドルが出て、ドラッグで端を動かせる（Shift で 15° 刻み）。HUD の「Line」に矢じり・線種の操作を足した。
- 操作は純関数（`setLineArrowHead` / `setLineStyle` / `setLineEnd` / `moveLineEnd` など）として export し、`getBasicLineApi(ctx.services)` でサービスとしても公開した。
- GPU 3D レンダラーが幅か高さが 0 の Shape（水平・垂直の線やコネクタ）を描かずに飛ばしていたのを直した。
