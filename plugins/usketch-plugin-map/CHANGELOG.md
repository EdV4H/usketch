# @edv4h/usketch-plugin-map

## 0.17.15

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3

## 0.17.14

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2

## 0.17.13

### Patch Changes

- d8c0d15: 拠点モードで領域（`territory.region.render` / `territory.label.render`）を表示している間、パンや関係ない変更のたびに全マス分の領域とラベルを描き直していたのをやめました。領域・拠点・タイルサイズ・render 関数が変わらない間は前回描いたものを使い回し、パンでは位置だけを動かします。見た目は変わりません。

## 0.17.12

### Patch Changes

- fd67baa: perf(map): 拠点マップ（base-map）の検索を図形の Map ごとに 1 回にする。パン・ホバー・選択のたびに拠点アイコン層と HUD が全図形を走査しなくなる
- 50e801b: 拠点に入ったときのバナー（`territory.enterBanner`）が、拠点モードの外でもパンのたびに足元の拠点を求めていたのをやめ、拠点モードの間だけ追うようにしました。拠点モードに入ったときは、立っている拠点を入場バナーなしで表示します。

## 0.17.11

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-store@3.16.1

## 0.17.10

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0

## 0.17.9

### Patch Changes

- b6a987f: 画面中央のワールド座標を共通の `screenCenterWorld` で求めるようにした。ビューポートが回転しているとき、map の拠点入場バナー・whistle の笛の位置と画面外インジケーター・ai-copilot に送る viewportCenter が画面中央からずれていたのを直す。

## 0.17.8

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-store@3.15.1

## 0.17.7

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-store@3.15.0

## 0.17.6

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0

## 0.17.5

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-store@3.13.2

## 0.17.4

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-store@3.13.1

## 0.17.3

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0

## 0.17.2

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-store@3.12.2

## 0.17.1

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-store@3.12.1

## 0.17.0

### Minor Changes

- 4a0ff52: 地面と固体の高さを、ボードの高さの窓口（`ctx.height` / `boardHeight`）から読み書きするようにしました（3D 標準対応 P3b、#1469）。今の動きは変わりません。
  
  - **map**: 地形を地面の提供元（優先度 0、`heightEnabled` のときだけ）として登録します。崖は「地面の持ち主が map のとき」だけ描きます
  - **elevation**: 標高を地面の提供元（優先度 `ELEVATION_GROUND_PRIORITY` = 10、場があるときだけ）として登録します。map を包む処理をやめたので、プラグインの並び順によりません。古い map のために `setHeightEnabled` での切り替えは次のメジャーまで続けます
  - **shape-3d**: 当たり判定を固体の提供元として登録し、地面の高さを窓口から読みます
  - **character**: 地面と固体の高さを窓口から読みます
  - `groundHeightService` / `solidHeightService` は窓口が答え続けるので、これらを読む・provide する古いプラグインとも組めます
- a35be12: Let hosts and the HUD choose how the infinite terrain is generated: `enableInfiniteTerrain({ gen: { scale, seaLevel } })` (smaller `scale` ⇒ wider land / forest / mountain regions at the same tile size; larger `seaLevel` ⇒ more sea), plus `getInfiniteGen` / `setInfiniteGen` / `setInfiniteRegion` (also on `getMapApi`) and the `regionSizeOf` / `scaleForRegionSize` / `REGION_SIZE_RANGE` helpers. The params are recorded on the board's tilemap (synced), so setting them while the terrain is off is kept for turning it on. The RPG マップ settings gain 「領域の広さ」 (a multiple of the default, 0.5–4) and 「海の割合」. Out-of-range values throw `RangeError` without touching the board; boards keep their recorded params unless a host passes `gen`. The territory cache is now keyed by the generation params too, and keeps only the last few results per map.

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
  - @edv4h/usketch-store@3.12.0

## 0.16.3

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-store@3.11.6

## 0.16.2

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-store@3.11.5

## 0.16.1

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-store@3.11.4

## 0.16.0

### Minor Changes

- 2af113c: 標高プラグインを追加した。ボードの地面に場所ごとの高さを持たせ、シードから無限の起伏を生成する（起伏そのものは同期せず、各クライアントが同じ値を計算する）。2D では高さの色分け・陰影・等高線で描き、`groundHeightService` を提供するのでキャラは坂を上下する。ブラシの差分はチャンクごとの Shape（約 3 KB）に持つ。map には高さを止める `setHeightEnabled` / `renderConfig.heightEnabled` を足し、標高の場があるボードでは map は色だけの平らな地図になる。Mode 7 の既定の tilt 層に `usketch-elevation:ground` を足した。

## 0.15.3

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-store@3.11.3

## 0.15.2

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-store@3.11.2

## 0.15.1

### Patch Changes

- Updated dependencies [ca67108]
  - @edv4h/usketch-store@3.11.1

## 0.15.0

### Minor Changes

- b2c73d5: The map's draw range and level of detail can now be adjusted (defaults unchanged): how far past the screen the ground is drawn in a 3D view (`groundOverscanMaxPx`), whether the cliffs also cover that ground (`reliefOverscan`), how many cells along the ground's edge stay flat (`reliefEdgeInset`), and the on-screen tile size for full detail (`fullDetailMinPx`). Set them from the Control HUD "RPG マップ" settings, `createMapPlugin({ detail })`, or `getMapApi(services).renderConfig`. `tileDetail` takes the threshold as an optional third argument, and `reliefCellRange` / `clampGroundOverscan` / `detailConfigPatch` are exported.

### Patch Changes

- 2f24534: Walking into new terrain no longer stutters as much: the ground and the Mode 7 relief are drawn chunk by chunk, so crossing a chunk edge builds only the chunks coming into view (chunks about to come into view are built ahead, one per frame, and stay hidden until needed). Each chunk is built as SVG/HTML markup instead of hundreds of React elements, and the shared pattern defs no longer rebuild every frame.
- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 0.14.1

### Patch Changes

- 2d972ec: マップ上をキャラで歩いたときの重さを改善する。地形は 16 マス単位のチャンクで描いてメモ化し、移動はラッパーの translate だけにする（キャラなど他の図形が動いても作り直さない）。段差（立体）は Mode 7 が `usketch:stage-3d` で 3D 表示中を知らせたときだけ組み立て、同じ高さ・地形が続く崖の面を 1 枚にまとめる。手描き風のゆらぎは feTurbulence をやめ、一度だけ作るタイル状のノイズ画像に置き換え、かかる範囲を画面内に絞る。カメラ回転中の描画範囲は角度に依存しない正方形にする。
- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0

## 0.14.0

### Minor Changes

- 8cb3482: map のセルに高さを追加。地形タイプから段（水 0 / 陸 1 / 岩 2 / 山 3 / 雪 4）を自動で決め、Mode 7 では段差を崖として立体表示する。キャラクターは「登れる段差」より高い崖を登れない（降りるのは自由）。高さは共有の `groundHeightService` で公開し、`getMapApi().getHeightAt()` でも取得できる。

### Patch Changes

- b04570b: キャラの「追従（向きで回転）」などでカメラが回転したとき、地形・段差・拠点・拠点アイコンのレイヤーも世界と一緒に回るようにする（world overlay 化し、表示範囲を回転した画面の外接矩形で取る）。
- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-store@3.9.2

## 0.13.7

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-store@3.9.1

## 0.13.6

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0

## 0.13.5

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-store@3.8.1

## 0.13.4

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-store@3.8.0

## 0.13.3

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 0.13.2

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0

## 0.13.1

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-store@3.5.4

## 0.13.0

### Minor Changes

- e1ddcca: 拠点編集 API の公開 (#992) と EnterBanner のヘッドレス化 (#993)。

  **#992 拠点編集を host に公開**: 拠点のミューテーション op を index から export — `createBase` / `setBeacon` / `deleteBase` / `setBaseRadius` / `setBaseIcon`（すべて Undo 対応）と型 `BaseDeps`（`{ store, commands, tile }`）。あわせて半径連動アイコンのプレビュー用に `baseIconFor` / `effectiveBaseIcon` / `BASE_ICON_TIERS`、既定半径 `DEFAULT_BASE_RADIUS` も公開。host は `baseStateStore.activeBaseId` と組み合わせ、DS 独自の拠点エディタ（半径スライダ + `ICONS` を使ったアイコン上書きグリッド）を組める。

  **#993 EnterBanner のヘッドレス化**: エリア入場トースト + 現在地インジケータを `territory.enterBanner.render` フックに委譲。プラグインは「ビューポート中心がいる拠点 + 入場遷移」の追跡を担い、host は見た目だけを返す（新 `EnterBannerState` 型: `current` / `entered` / `enteredKey`）。フック未指定なら EnterBanner は描画されない（region/label と同じ headless 方針）。デモアプリ(community) は `stockTerritoryStyle` に reference 実装を持ち従来の見た目を維持。

## 0.12.0

### Minor Changes

- 9fb20e7: 拠点 (base) の仕様を刷新: 拠点自身がランドマークアイコンを持つように。
  - **拠点がアイコンを表示**: 拠点を置くと、そのマスに自動でアイコンが表示される（別途スタンプする必要なし）。アイコンは既定で**半径の大きさに連動**（半径 1–8=`tent` / 9–16=`town` / 17+=`castle`）し、拠点設定で任意アイコンに上書きも可能（`BaseInfo.icon`）。アイコンは派生値で保存しない（territory と同じく beacon から描画）。
  - **配置の自由化**: base モードのクリックは、除外地形（水など）以外の**任意のセル**に拠点を設置できる。以前の「アイコンのあるマスのみ」制約は撤去し、代わりに除外地形ガードを追加。
  - **スタンプモードの廃止**: 独立した `stamp` モードと世界レイヤーのアイコングリッド描画を廃止し、アイコンは拠点に一本化。36 種のアイコンは拠点のアイコン上書き候補として利用可能。
  - `setBaseRadius` / `setBaseIcon`（Undo 対応）を追加し、HUD の「拠点: 半径とアイコン」から半径とアイコン上書きを編集可能に。

  注: 既存ボードにスタンプ済みのグリッドアイコン (`TileMapShapeData.icons`) は表示されなくなります（データは保持）。

- b353ab2: アイコンセットを別パッケージ `@edv4h/usketch-map-icons` に分離 + territory 描画をヘッドレス化。

  **新パッケージ `@edv4h/usketch-map-icons`**: RPG マップのアイコン定義（`ICONS` / `ICONS_BY_KEY` / `IconDef` / `IconCategory` / `ICON_CATEGORIES` / `SvgNode`）をデータのみの依存ゼロパッケージとして切り出し。プラグインからも従来どおり re-export するため既存の `import { ICONS } from "@edv4h/usketch-plugin-map"` は不変。

  **territory のヘッドレス化（破壊的変更）**: プラグインは領域(range)・ラベルを自前で描画しなくなり、`territory.region.render` / `territory.label.render` フックにホストの描画を委ねる。`TerritoryStyle` から stock 用パラメータ `fillOpacity` / `border` / `ring` / `label.enabled` を削除（描画は完全にホスト側の render で行う）。既存のデモアプリ（community）は reference 実装 `stockTerritoryStyle` を持ち従来の見た目を維持。render フック未指定だと領域・ラベルは描画されない。

- b08b570: territory の範囲描画に完全カスタムフック `region.render` を追加 (#990)。

  `label.render` と同じく、レイヤーが位置決め・ビューポート追従・重なり順・`show` 連動・再描画を担い、ホストは見た目だけを返せる。`region.render(region)` が設定されると、full detail 時はストックの塗り/枠/リングの代わりにホストの SVG を各領域に描画する（coarse LOD はストックのブロックのまま）。ワールド座標の SVG を返す（レイヤーがビューポート変換を適用）。`null` を返すとその領域は描画しない。

  ホストが描画に必要なジオメトリを渡す新しい `TerritoryRegion` 型（`baseRegions()` で取得）:
  - `baseId` / `name` / `color` / `anchor{x,y}`（bbox 中心・ワールド）/ `count`
  - `cells`（cellKey 群）/ `tile` / `bounds`（ワールド bbox）
  - `beaconCell` / `radius`（リング描画用）
  - `outline`（露出エッジの SVG パス・ワールド座標。枠線描画用）

  `TerritoryRegion` と `baseRegions` を公開 export に追加。

### Patch Changes

- Updated dependencies [b353ab2]
  - @edv4h/usketch-map-icons@0.1.0

## 0.11.1

### Patch Changes

- 355717d: 拠点領域 (territory) が無限地形の生成マスを考慮するように修正 (#982)。
  - exclude / コアディスクの判定を **実効地形**（`cells[k] ?? baseTerrainAt(seed, …)`）で行うようになり、`baseSeed` で生成された海がコアディスクに取り込まれなくなった。以前は保存済みマス (`cells[k]`) しか見ていなかったため、生成マス（`undefined`）が exclude されず領域に含まれていた。
  - コアディスクにも exclude を適用（従来は半径内を無条件に領有していた）。
  - 領域キャッシュのシグネチャに `baseSeed` を含め、再シード時に再計算されるようにした。
  - ビーコン（拠点）はランドマークのアイコンが置かれたマスにのみ設置できるように制限（アイコン以外の空きマスには置けない）。

## 0.11.0

### Minor Changes

- e00b876: feat(map): customizable territory (領域) overlay + host-facing territory readout

  Two host-integration points for the base "territory" feature:
  - **Custom UI** — `createMapPlugin({ territory })` now takes a `TerritoryStyle`:
    `fillOpacity`, `border` (ratio/opacity), `ring` (enabled/strokeWidth/dash/opacity),
    `label` (enabled + a `render(anchor)` override for the name chip), and
    `show: "base-mode" | "always"` (default `"base-mode"` — only while editing bases;
    `"always"` surfaces areas to end users). Merges over the defaults, so omitting it
    keeps the stock look.
  - **External readout** — the map service (`getMapApi(app.services)`) gains
    `getTerritory()` (`cellKey → baseId`), `getBaseAt(x, y)`, `getBases()`,
    `getBaseRegions()` (per-base centre / colour / cell count), and
    `onTerritoryChange(cb)`, so a host can drive its own minimap / area labels /
    "you are in X" without importing internals.

  Also exports `baseIdAtWorld`, `baseRegionAnchors`, `getBaseMap`, `BaseRegionAnchor`,
  and the `TerritoryStyle` / `resolveTerritoryStyle` / `DEFAULT_TERRITORY_STYLE` types.

## 0.10.0

### Minor Changes

- a1de384: feat(map)!: world-layer icons are now GRID DATA on the tilemap, not free shapes (#955)

  Placed map icons and base beacons are unified into the tilemap's cell-grid model
  (the same island pattern as terrain), so the generic Select tool can't touch the
  world layer — there are no shapes to grab — while the Map tool edits it directly.
  - Icons live on `TileMapShapeData.icons` (`cellKey → iconKey`, one per cell). The
    Map tool's **stamp** writes a cell and **eraser** removes it (icons take priority
    over terrain). They render via the new `MapIconGridLayer` (order 44: above
    terrain/base, below host resource shapes). Persist / sync / undo for free.
  - Base beacons are now **cells**: `BaseInfo.beaconCell` (`cellKey`) replaces
    `beaconIconId`. Base mode sets the beacon at the clicked cell; territory + the
    radius ring derive from the cell centre.

  **BREAKING** (clean break — no data migration; pre-1.0):
  - The `map-icon` shape type is **removed**: `MAP_ICON_TYPE`, `MapIconShapeData`,
    `makeMapIcon`, and the shape definition no longer exist / are no longer exported.
    Old boards' free `map-icon` shapes are ignored (not rendered). Hosts wanting
    freely-movable markers should use their own shape type.
  - `BaseInfo.beaconIconId` and `MapIconShapeData.meta.baseId` are gone; existing
    bases without a `beaconCell` have no territory until a beacon is re-placed.
  - New: `renderIconAt(iconKey, col, row, tile)` exported for drawing a grid icon.

## 0.9.0

### Minor Changes

- 5e301c0: map: ホスト向け `MapApi` サービスを追加（`getMapApi(app.services)` / #927・#946 の一般化）

  これまで #927（tool-state）・#946（無限地形）で場当たりに export していたホスト向け操作を、
  `defineService` の標準シームに集約。プラグインが `setup` で `mapService.provide(ctx.services, createMapApi(ctx.store))`
  し、ホストは `getMapApi(app.services)?.enableInfiniteTerrain({ seed })` のように、個別 export 名も
  store も知らずに駆動できる（プラグイン不在なら `undefined`）。

  `MapApi` は store バインド済みの無限地形操作（enable/disable/get/set/isEnabled）＋ reactive
  stores（`toolState` / `renderConfig`）を公開。既存の関数/ストア export は後方互換で維持。これが
  「操作ロジックは純関数、HUD はそれを呼ぶだけ、ホスト向けは service で公開」規約の参照実装。

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-store@3.5.3

## 0.8.0

### Minor Changes

- 96777bd: map: 無限ベース地形を HUD 以外から制御できる公開 API（#946 / #937 follow-up）

  `#937` の無限ベース地形（`tilemap.baseSeed`）を、Control HUD の「無限地形」トグルに依存せず
  **ホスト独自 UI から enable/disable/seed** できるようにする公開 API を追加。seed は shape に載る
  同期状態なので、`renderConfigStore` のような module-scoped store ではなく **`BoardStore` を受け取る
  関数**として提供する。HUD のトグルもこの API を呼ぶよう変更し、実装を一本化。
  - `infinite-terrain.ts`: `enableInfiniteTerrain(store, { seed?, tile? })` / `disableInfiniteTerrain(store)` /
    `getInfiniteSeed(store)` / `isInfiniteTerrainEnabled(store)` / `setInfiniteSeed(store, seed|null)` /
    `DEFAULT_INFINITE_SEED`。HUD と同じロジック（seededTilemap ?? lowestTilemap ?? 生成、`baseGen` 凍結、
    seed 整数丸め、決定論的ターゲット選択）。
  - `use-infinite-terrain.ts`: `useInfiniteTerrain(store)` — reactive な `seed`＋`enable/disable/setSeed`
    を返す React hook（issue の option 1 の使い勝手）。shape 変更のみ購読（pan/zoom では再描画しない）。
  - index から re-export: 上記 API に加え、issue が挙げた `seededTilemap` / `lowestTilemap` / `isTileMap` /
    `makeTileMap` / `resolveTilemap` / `DEFAULT_BASE_GEN` / `baseTerrainAt` / `BaseGenParams`。
  - 公開 API の単体テストを追加。

## 0.7.0

### Minor Changes

- 3de7408: map: 無限・手続き生成のベース地形（チャンク読み込み Phase 1 / #926）

  ワールドマップを**実質無限**にする最初の段階。未設定セルを、seed とワールド座標の
  **決定論的な純関数** `baseTerrainAt(seed, col, row)` で埋める。関数はどの座標でも定義され、
  連続ノイズを world 座標でサンプルするため、**チャンク境界でシームレス**・**保存不要**
  （未編集の地形は seed から再生成でき、無限に広げてもデータが増えない）。編集した差分は
  従来どおりスパースな override として shape に残る。
  - 新規 `base-terrain.ts`: `baseTerrainAt`（固定グローバル閾値で band 分類）＋チャンク単位の
    LRU キャッシュ＋`makeTerrainSampler`（override ?? base）。
  - `map-layer.tsx`: 無限ベース描画パス（可視セル範囲のみ描画＝O(visible)、full/coarse 両対応、
    オートタイルは総関数 sampler 経由でチャンク境界の破綻なし）。空ボードでも描画。
  - `tilemap-shape.ts`: `baseSeed?: number` を `tilemap` shape に追加。seed は**アプリローカルな
    render config ではなく shape（同期・永続対象）に持つ**ので、生成した世界は**リロードしても
    消えず、ボード上の全員に同期**される。
  - `tilemap-shape.ts`: `baseGen?: BaseGenParams`（`version`＋`scale`/`seaLevel`/`gMin`/`gMax`）を
    shape に記録し、**生成契約を凍結**。既定値をチューニングしたりアルゴリズムを差し替えても、
    既存ボードは自分が生成された時のパラメータで描かれ続ける（未設定＝v1 として `resolveBaseGen`
    でフォールバック）。`baseTerrainAt`/`makeTerrainSampler` はこの params 駆動に変更。
  - HUD「RPG マップ」の **「無限地形」トグル＋「シード」** は tilemap shape の `baseSeed`＋`baseGen`
    を読み書きする（無ければ空 tilemap を生成して stamp）。
  - 決定論・分布・sampler・パラメータ凍結（`baseGen`）の単体テスト。

  後続（Phase 2/3）で、編集差分のチャンク shape 化（独立同期）／サーバー空間ストリーミングを予定。

- 3ec0a5c: map: 領域塗り／塗りつぶしを無限ベース地形に対応（sampler ベース＋上限で安全化）

  無限ベース地形（`baseSeed`）が有効なとき、塗りつぶし／領域塗りが**未編集セルの見た目どおりの
  地形（sampler = override ?? base）**を対象に flood するようになった。従来はスパースな override
  （`cells`）だけを見ていたため、生成された地形の上ではまともに塗れなかった。
  - 新規 `samplerFloodFill(sample, startCol, startRow, maxCells)`（`autotile.ts`）: サンプラ上を
    **幅優先**で flood。無限に連結しうるので `maxCells`（8192）で上限を設け、上限に達したら
    `truncated` を返す。
  - `map-tool` の `doFill` / `doRegionFill`: 無限ベースが有効なら sampler 経路を使い、**囲まれた
    領域（上限内で自然終了）はそのまま塗り、囲まれていない開けた地形（上限到達）は塗らずに中止**
    （`map:fill-aborted` イベントを発火）。有限ボードの従来挙動は不変。
  - 単体テスト（enclosed 充填・open 打ち切り・BFS・sampled 地形の尊重）を追加。

  後続: 中止時のユーザー通知（HUD トースト）と、`emptyTerrain`（無限の海）モードへの拡張。

## 0.6.0

### Minor Changes

- 091ef4a: map: ツール状態の公開 reactive store を export（#927）— ホスト独自 UI から mode/terrain/icon を駆動可能に

  Control HUD（`debug-hud`）以外の UI（ActionRing / ラジアルメニュー / 独自ツールバー等）から
  マップツールの状態を切り替えられるよう、内部の app-local reactive store を公開した。
  `renderConfigStore` と同じ「public reactive store（get/set/subscribe）」パターンで一貫。

  追加 export（`@edv4h/usketch-plugin-map`）:
  - `toolStateStore` ＋ `type MapToolState` ＋ `useMapToolState()` — mode / terrain / iconKey / excludeTerrains
  - `MAP_MODES`（`brush|eraser|fill|region|stamp|generate|base` の順序付き配列。`MapMode` はこれから派生）
  - `rangeEraseStore` ＋ `type RangeEraseTargets` ＋ `useRangeEraseTargets()`
  - `genStateStore` ＋ `type GenState` / `type WorldRect` ＋ `useGenState()`
  - `baseStateStore` ＋ `type BaseToolState` ＋ `useBaseState()`
  - `type ReactiveStore`（各 store の共通インターフェース）

  既に export 済みの `TERRAINS` / `ICONS` / `MAP_MODES` と組み合わせて、ホストが Control HUD に
  依存しないツール切替 UI を実装できる。いずれも同期対象外（presentation/interaction state）。

## 0.5.2

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-store@3.5.2

## 0.5.1

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-store@3.5.1

## 0.5.0

### Minor Changes

- 1014b79: 拠点をレジストリごと削除する「アクティブ拠点を削除」アクションを HUD に追加。アクティブ拠点を選んで実行すると、その拠点が一覧から消え領地も消える（ビーコンアイコンの `meta.baseId` も解除、アイコン自体は残す）。undo 可能。`deleteBase(deps, baseId)` を base-ops に追加。
- 9be5be3: 拠点テリトリーを「ビーコン派生」モデルに作り直し。各拠点はビーコン（map-icon）を1つ持ち、テリトリーは保存値ではなく **派生値** として計算する:
  - ビーコン中心から **半径内のコア円は塗りに関係なく常に領地**。
  - コアに **4連結した「塗られたマス」も領地**（連結していない塗りマスは無効）。
  - 拡張は **除外地形（例: 海）を壁として通さない**。
  - 2拠点が競合する塗りマスは **最近傍ビーコン** が取得。

  派生は `cells` の同一性＋ビーコン署名でメモ化（`WeakMap`）し、地形塗り commit / ビーコン移動・半径変更時のみ再計算。ビーコンを動かす・半径を変える・地形を塗ると**自動追従**する。owner を同期しないため各クライアントで決定的。

  破壊的変更: 手動の拠点ブラシ（割り当て/消す/島に割当）と `base-map.owner` フィールドを**廃止**（旧保存データの領地は失われる）。範囲消去の「拠点」対象も撤去（地形のみ）。`@edv4h/usketch-plugin-map` の `OwnerMap` を撤去し `Territory` / `computeTerritory` を追加、`BaseInfo` に `radius` / `beaconIconId` を追加。#847 の一発コマンド（`assignRadiusFromIcon`）を本モデルで置換。

- 294a5e8: 拠点ツールに「アイコン中心」モードを追加。map-icon をクリックすると、その中心から指定半径（マス）内のタイルをアクティブ拠点の領地として一括で塗る（1 操作 = 1 undo）。除外地形（例: 海）をグローバル設定でき、除外マスや空きマス（emptyTerrain）は領地から外れる。半径はアイコンごとに設定でき（クリック時の半径がアイコンに記録される）、base モードではビーコンアイコンに半径リングを表示する。
- faba3c7: 拠点テリトリーを「手塗り連結」モデルに変更。コア（半径内）は塗りに関係なく常時エリア。加えて、**ユーザーが手で塗ったマス**（ブラシ/塗りつぶし/領域塗り）が拠点コアに連結していればエリアに（半径上限なし）。**自動生成された地形は拡張に使わない**ため、生成した大陸をビーコン設置しただけで丸ごと取られることがなくなる。海・除外地形は壁。

  tilemap に手塗りセルの記録 `handPaint` を追加（生成はこれを設定しない／上書き時はクリア）。territory の拡張は `handPaint` かつ非除外セルのみを通す。

- 49f0043: 拠点テリトリーを「半径内＋連結した陸」に限定するよう変更。従来は連結した塗り陸が半径を超えて島全体まで広がったが、**ビーコンから半径マス以内で、かつビーコンに連結した塗り陸だけ**を領地にする（海・除外地形は壁、半径外は切り捨て、ビーコンのセルは常にシード）。radius が拡張距離の上限として機能し、繋がった大陸全体を占有しなくなる。

### Patch Changes

- e5b276f: 拠点モードでアイコンをクリックしたとき、アクティブ拠点が無いと無反応だった問題を改善。拠点が無ければ**自動で1つ作成してアクティブにし**、そのアイコンをビーコンに設定する（1クリックで領地が出る）。任意の map-icon がビーコンになる。
- 865ed69: 拠点テリトリーの拡張が `emptyTerrain`（例: 海）のフォールバックを通ってしまい、未塗りの空マスまで「塗られている」扱いで連結が無限に広がる不具合を修正。拡張は**実際に塗られたマス**（tilemap.cells に存在するセル）のみを通すようにした。これによりビーコン設定時にテリトリーが表示されない/固まる問題を解消。`computeTerritory` の `empty` 引数を撤去。

## 0.4.0

### Minor Changes

- 733df55: 各プラグインの独自 UI を Control HUD（`ctx.actions` / `ctx.hud.registerSettings`）へ移行し、オンキャンバスの独自コントロールを削減。
  - map: `MapPalette` / `RangeErasePalette` を撤去し、モード・地形・アイコン・領域塗りの除外・生成・拠点・範囲消去対象を HUD の settings/actions に移行（`registerMapHud`）。マップツールのキャンバス操作は不変。
  - reactions: 絵文字選択を HUD action 化（数字キーは維持）。
  - voting: 「投票を作成」を HUD の param-form action に。
  - shape-group: グループ化/解除を HUD action に（選択状態で活性、ショートカット維持）。
  - canvas-filter: 常設インジケータを撤去し、フィルタ設定を開く/解除/タイムトラベル終了を HUD action に。
  - avatar: ツール切替と重複するラジアルメニューを撤去（ツール切替は HUD のツール一覧に一本化）。アバター描画は不変。

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-store@3.5.0

## 0.3.0

### Minor Changes

- 58198c5: マップパレットに「領域塗り」モードを追加。クリックした地点と同じ地形で繋がっている連結領域を、選択した地形で一括塗りする。パレットで「除外」地形（複数選択可）を指定でき、除外した地形のセルは塗り替えられず保護される（除外地形をクリックしても無効）。1 操作 = 1 undo。
- ce0864b: 「チーム」機能を「拠点」に全面改名。UI 表記だけでなく内部識別子も刷新した（shape 型 `team-map`→`base-map`、`TeamMapShapeData`→`BaseMapShapeData`、`TeamInfo`→`BaseInfo`、`teamStateStore`→`baseStateStore`、マップツールの `team` サブモード→`base` など）。

  破壊的変更: 旧 `team-map` 型で保存済みの拠点データは読み込まれなくなる（shape 型が変わるため）。`@edv4h/usketch-plugin-map` から re-export していた `TeamInfo` / `TeamMapShapeData` などの型名も変更。

### Patch Changes

- f8a3669: マップパレット／範囲消去パレットのクリックがキャンバスに貫通し、パネル操作時に意図しない地形・アイコンが追加されてしまう不具合を修正。パネルの pointer イベントの伝播を止め、アクティブツールが発火しないようにした（他プラグインの UI オーバーレイと同じ規約）。
- 24c6159: 範囲消去ツールを map ツールの左パレット（モード行）からも起動できるように。「範囲消去」チップを押すと範囲消去ツールに切り替わる。範囲消去パレットには「← マップツールへ」ボタンを追加し、キーボード無しで相互に行き来できる。
- 7d84d7b: チームの陣地色塗り（TeamAreaLayer）をチームモード時だけ表示するように変更。入場バナー（EnterBanner）と同じく `map ツール + team サブモード` のときのみ描画し、他モードでは地図がすっきり見えるようにした。
- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-store@3.4.1

## 0.2.0

### Minor Changes

- 4090179: RPG マップ・タイルペイントプラグイン `@edv4h/usketch-plugin-map` を新規追加。

  デザイン「手描きRPGマップ・素材」の語彙を uSketch の layer/shape/tool 機構に実装:
  - **地形タイルペイント**: 12 種の地形（草原/森/水辺/砂漠/山/道/雪原/沼地/溶岩/石床/畑/花畑）を
    40×40 グリッドにブラシで塗る。外周（辺）が一段濃くなるオートタイル。ブラシ / 消しゴム / 塗りつぶし。
  - **アイコン 36 種**（ランドマーク12・オブジェクト12・マーカー12）をパレットから選んでスタンプ配置。
  - **Tweaks**: カラフル⇔モノクロ、揺らぎ線⇔クリーン線、線の太さ（パレット＋Control HUD 両対応）。

  アーキテクチャ: 地形の描画は専用 **MapLayer**（全 shape の背面）、地形データは data-only の
  `tilemap` shape に保持（shape ストア経由で Yjs 同期・Undo が無料。`island` と同じ
  「データは shape・描画は layer」パターン）。アイコンは通常の選択可能な `map-icon` shape。
  SVG 素材は `dangerouslySetInnerHTML` 不使用（パース済みノード木を React で描画）。

  community ページ（ワールドマップ空間）の基本プラグインに組み込み（`createMapPlugin()`）。
  ツール `map`（ショートカット `m`、アバターのラジアルメニューにも表示）。

- d8daaaa: 空きマス（未設定タイル）の扱いを設定可能に。`createMapPlugin({ emptyTerrain: "water" })` オプション、または Control HUD の「空きマス」設定で、未ペイント/画面外のマスを指定地形（例: 海）として**描画＋判定**できる。null（既定）は従来どおり透明。`terrainAtCell(cells, col, row, empty?)` ヘルパで「未設定なら fallback 地形」を取得できる。
- c7f0499: マップ生成に「島（海に囲まれた1つの島）」ジェネレータを追加。

  標高に**乗算の放射状マスク**（box 中心で 1、辺で 0）を掛けることで、外周が必ず海になる
  単一の島を生成する。パラメータは 地形の細かさ / 海面 / 島の大きさ（大きいほど陸が縁に近づく）。
  既存の「群島（islands）」は縁フォールオフで複数島、「島（island）」は 1 つの島を海が完全に囲む点が異なる。

- 0fd371a: マップ生成機能を追加（アルゴリズムを選んで地形を自動生成）。
  - **拡張可能な Generator レジストリ**（`GENERATORS`）。ビルトイン 2 種:
    - `noise`（大陸）: value-noise fBm 標高 → 水/砂/草/森/山/雪のバンド。
    - `islands`（群島）: 縁フォールオフで水に囲まれた複数島（将来のコミュニティグループ化の土台）。
  - **展開範囲**: 「生成」モードで**キャンバスをドラッグ→矩形範囲**に生成、または**「ビュー全体に生成」**（無限キャンバスのため "全体" = 現在のビュー可視範囲）。範囲は最大 256×256 セルにクランプ。
  - **シード＋パラメータ**: シード入力＋🎲（新シード）＋「再生成」（同一シード/パラメータで直前範囲へ再適用）。海面・細かさ・島らしさをスライダー調整。決定論的（同 seed → 同マップ）。
  - 生成は既存 `tilemap` shape の対象ボックス内を置換し、**1 生成 = 1 undoable コマンド**（既存の shape ストア経由で Yjs 同期・Undo）。
  - 生成器は seeded PRNG（mulberry32）＋外部依存なしの value-noise。単体テスト（決定論・被覆・海面/フォールオフ）を追加。

- 46f4dfc: map ツールに「範囲消去」モードを追加。ドラッグした矩形範囲の地形タイルを一括削除できる（生成の範囲ドラッグと対の操作）。破線プレビュー付き、1 操作 = 1 undoable コマンド。範囲外・空セルは無変更。
- 57a6489: MapLayer（地形タイル）に LOD（Level of Detail）を追加。

  画面上のタイルサイズ（`tile × zoom` px）と全体の `renderMode` に応じて段階的に簡略化し、
  ズームアウトや大きなマップでの描画コスト（SVG ノード数・pattern/filter）を抑える:
  - **full**（14px/tile 以上）: pattern＋オートタイル外周strip＋セル境界＋揺らぎ filter（従来）。
  - **mid**（6px 以上）: pattern 塗りのみ（strip/境界/揺らぎなし）。
  - **low**（6px 未満）: 単色塗り＋セルを N×N ブロックに**ダウンサンプル（多数決）**して DOM ノードを削減。

  グローバル `renderMode === "lod"` のときは最大でも mid に制限。pure ロジック（tier 判定・
  ブロック係数・ダウンサンプル）に単体テストを追加。

- 75f2fd2: 範囲消去ツールに「消す対象」の選択（複数選択）を追加。ツール起動中に表示される小パレットで **地形 / チーム** を個別に ON/OFF でき、ドラッグした範囲では選んだ対象だけを消去する（例: チームのみ ON なら地形は残してチームエリアだけ範囲削除）。既定は両方 ON。どちらも OFF なら no-op。
- 2bdecbb: 「範囲消去」を map ツールのモードから**独立したツール**に分離。アバターのラジアルメニューに別項目として並び、ショートカット `x` で起動できる。ドラッグした矩形範囲の地形＋チーム所有をまとめて消去（1 操作 = 1 undo）。共通ロジックは `range-erase.ts` に切り出し。
- b743adf: チームのエリア機能を追加（タイルベース所有＋RPG 風の入場演出）。

  community のワールドマップ上で、各チームが持つエリアをタイルで指定し、そこに入ると分かるようにする。認証チーム機構が無いため **完全に client-side（Yjs 同期の shape）** で実装。
  - **チーム** = 地図上で作る名前付きグループ（色付き）。data-only の `team-map` shape に `teams`（レジストリ）と `owner`（cellKey→teamId の疎マップ）を集約し同期・Undo。
  - **エリア指定** = map ツールの「チーム」モードで、割り当て/消すブラシでタイル所有を塗る＋**島に割当**（tilemap の連結 land を flood-fill で一括割当）。1 操作 = 1 undoable コマンド。
  - **描画** = `TeamAreaLayer`（地形の上・shape の下、order 42）が半透明の陣地色＋国境枠＋チーム名ラベルを描画。terrain と同じ LOD（tier/ブロック統合）＋可視カリング。
  - **入場演出** = 自分のビューポート中心が乗っているチームを監視し、入った瞬間に「⚔ ◯◯ のエリアに入った」バナー＋現在地チップを表示（ローカルのみ）。
  - 純ロジック（島 flood / 所有ルックアップ / ラベルアンカー）に単体テスト。

### Patch Changes

- c272dcf: emptyTerrain 設定時、空きマス（未設定タイル）にもタイルグリッド線を表示するよう修正。これまで空きマス背景は不透明な1枚塗りでグリッドが出ず、塗ったタイル（各セルの CELL_LINE）との間で格子の見え方が不一致だった。背景に同じ tile グリッドのパターンを重ねて揃える。
- 9399a4e: マップ生成: 初期値だとほぼ全面が海になる問題を修正。
  - 生成ごとに標高フィールドを実際の min/max で 0..1 に**コントラスト正規化**し、`seaLevel`
    が「海面の割合」として安定して効くように（raw fBm は 0.5 付近に密集し、しきい値が過敏で
    少しの海面上昇で全面海になっていた）。
  - 既定海面を引き下げ（noise 0.38→0.30、islands 0.50→0.40、falloff 0.60→0.50）。
  - 既定パラメータで陸と海が必ず混在することを担保するテストを追加。

- 484e554: Map ツール内で配置済みアイコンを削除できるようにした。

  これまで削除は select ツール専用（`getActiveToolId() !== "select"` でガード）のため、
  Map ツール中はアイコンを消せなかった。消しゴムモードでアイコンをクリックすると、その
  アイコンを削除するようにした（地形セルは従来どおりドラッグで消去）。パレットに
  「アイコンはクリックで削除」のヒントを追加。select ツールに切り替えての削除も従来どおり可能。

- d8c0d09: Map タイル LOD の引き（ズームアウト）時のパフォーマンスを大幅改善。

  これまでの中間段（mid）はズームアウトしてもセルごとに SVG pattern 塗りを続けており、
  画面に大量のセルが入ると pattern 付き `<rect>` が数千〜数万個生成されて激重になっていた。
  - LOD を **full / coarse の2段**に整理:
    - **full**（画面上タイル ≥ 24px）: pattern＋外周strip＋揺らぎ。**可視セル範囲のみ**走査（O(可視)、O(全セル)でない）。
    - **coarse**（< 24px＝引き）: **pattern をやめて単色**、かつ**必ずブロック統合**（`ceil` で factor ≥ 2）。
      画面上のブロックサイズを ~24px に保つため、**描画ノード数が地図サイズ・ズームに依存せず頭打ち**に。
  - 揺らぎ filter は full のみ。global `renderMode === "lod"` は常に coarse。

- 5020834: 「範囲消去」でチームエリアも消せるように。ドラッグした矩形範囲内の地形タイルに加え、チーム所有（team-map の owner）も同じ範囲でまとめて削除する。地形＋チームを **1 操作 = 1 undoable コマンド**で消去（どちらも疎スキャンで、変更が無い方はコマンドに含めない）。
- 108d4be: チームの入場インジケーター（入場バナー＋「現在地: ◯◯」チップ）を、map ツールが「チーム」モードのときだけ表示するように変更。通常の地形編集・閲覧中は非表示になる。
- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-store@3.4.0
