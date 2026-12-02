# @edv4h/usketch-plugin-bg-layer

ボードの**背景**（グリッド・ドットのさらに下）に、単色・画像、またはホストが足した描き方
（柄・動くエフェクトなど）を敷くプラグイン。背景を**どこに保存するか**（ボードごと・ページごと・
人ごと…）はホストが決め、`BackdropSource` で渡す。

グリッド・ドット（`@edv4h/usketch-plugin-bg-grid` / `@edv4h/usketch-plugin-bg-dots`）とは別のレイヤーなので、
両方を重ねて使える（暗い背景の上でグリッドを明るい線にするには、それらの `bg:set-style` を使う）。

## 使い方

```ts
import { createBgLayerPlugin, type BackdropSource, type BackdropSpec } from "@edv4h/usketch-plugin-bg-layer";

// 背景の置き場所。例: Y.Map に 1 つの spec を置く
const source: BackdropSource = {
	get: () => (map.get("spec") as BackdropSpec | undefined) ?? null,
	subscribe: (listener) => {
		map.observe(listener);
		return () => map.unobserve(listener);
	},
};

const app = await createApp({
	store,
	plugins: [
		createGridBgPlugin(),
		createBgLayerPlugin({ source }), // グリッド・ドットより後に並べても、描く順は order で決まる
	],
});
```

背景を変えるのは、ホストが `source` の中身を書き換えるだけ（プラグインは `subscribe` で知る）。
読めない値（同期した doc から来た不正な値など）は `parseBackdropSpec` で弾かれ、何も描かない。

## spec の形

```ts
interface BackdropSpec {
	kind: string; // 登録した kind の ID（組み込みは "color" / "image"）
	params?: unknown; // kind ごとの値（kind の parseParams が確かめる）
	anchor?: "world" | "screen"; // 動き方。省略時（や kind が描けないとき）は kind の defaultAnchor
	dim?: number; // 0–1。上に dimColor のベールを重ねて薄くする（忙しい画像の上でも図形が読めるように）
	dimColor?: string; // ベールの色。省略時は白
}
```

- `world` … ボードと一緒に動く（パン・ズームでシェイプと一緒に動く。敷き詰めた柄など）。
- `screen` … 画面に固定した壁紙（ボードがその上を動く）。

## レイヤー

| ID | 動き方 | 3D 表示 |
|---|---|---|
| `BG_LAYER_IDS.world` (`bg-layer-world`) | ボードと一緒 | 傾く（遠くの地面の下まで `overscan` ぶん広げて描く） |
| `BG_LAYER_IDS.screen` (`bg-layer-screen`) | 画面に固定 | 傾かない |

どちらも `fixed` レイヤーで、既定の `order` は `DEFAULT_BG_LAYER_ORDER`（5。グリッド・ドットの 10
より下）。`createBgLayerPlugin({ order })` で変えられる。今の背景は、その anchor のレイヤーにだけ描かれる。

## 組み込みの kind

| ID | params | anchor |
|---|---|---|
| `color` | `{ color }`（CSS の色） | どちらでも（既定 `screen`） |
| `image` | `{ src, fit?: "tile" \| "cover" \| "contain"（既定 cover）, tileSize? }` | どちらでも（既定 `screen`。`world` はいつも敷き詰め） |

組み込みの `image` は `http(s):`・`blob:`・`data:image/…` を読む。読める URL を絞る・署名する・
アセット ID を URL にするときは `image.resolveSrc` を渡す（`undefined` を返すと描かない）。
`world` の敷き詰めは正方形のマスに画像を収める（`xMidYMid meet`）ので、正方形でない画像では
マスのあいだに隙間ができる。

```ts
createBgLayerPlugin({
	source,
	image: {
		resolveSrc: (src) => (src.startsWith("https:") ? src : undefined),
		// 書き出しは SVG を <img> で画像にするので外の URL は読まれない。前もって data: URL にしておく
		resolveExportSrc: (params) => cache.get(params.url),
	},
});
```

組み込みを入れずに自分の kind だけにするときは `builtinKinds: false`（同じ ID の kind を `kinds` で渡せば置き換わる）。

## kind を足す

```ts
import { type BackdropKind, BackdropPatternBox } from "@edv4h/usketch-plugin-bg-layer";

const stripes: BackdropKind<{ color: string; size: number }> = {
	anchors: ["world", "screen"],
	defaultAnchor: "world",
	parseParams: (raw) => (isStripes(raw) ? raw : null), // null なら描かない
	render: (ctx) => <Stripes {...ctx} />, // React のコンポーネントとして呼ばれる（hooks を使える）
	renderExport: (ctx) => <StripesSvg {...ctx} />, // 範囲の書き出し用（ボードの座標の SVG）。省略すると書き出さない
};

createBgLayerPlugin({ source, kinds: { stripes } });
// あとから: bgLayerService.get(app.services)?.registerKind("stripes", stripes)
```

`render` に渡る値（`BackdropRenderContext`）:

- `params` / `anchor` / `viewport`
- `overscan` … 3D 表示のとき、画面の外へ何 px 広げて描くか（平らなボードでは 0）
- `paused` … 動く kind は止める（ホストが `setPaused(true)` した、またはタブが隠れている）
- `reducedMotion` … 見ている人が `prefers-reduced-motion: reduce`（動く kind はこれにも従う）

`world` で敷き詰める柄は `BackdropPatternBox` を使うと、ビューポートに合わせたずれと 3D の
`overscan` を任せられる。

`renderExport` に渡る値（`BackdropExportContext`）は `params` / `anchor` / `rect`（書き出す範囲、
ボードの座標）/ `zoom`（書き出す倍率）/ `idPrefix`（SVG の id の頭）。`screen` の背景は画面の px で
決まるので、`zoom` でボードの単位に直して描く。

## サービス (`bgLayerService`)

```ts
import { bgLayerService } from "@edv4h/usketch-plugin-bg-layer";

const api = bgLayerService.get(app.services);
api?.getSpec(); // 今の spec（parseBackdropSpec 済み）
api?.kindIds(); // 登録されている kind の ID
api?.registerKind(id, kind); // 足す（同じ ID は置き換え）。外す関数を返す
api?.refresh(); // spec 以外に kind が読むもの（resolveSrc の答えなど）が変わったとき
api?.setPaused(true); // 動く背景を止める（「背景の動きを止める」設定など。WCAG 2.2.2）
api?.isPaused();
```

## 書き出し

`world` のレイヤーが `renderExportBackground` を持ち、背景を anchor にかかわらず 1 回だけ書き出す
（`dim` のベールも重ねる）。`@edv4h/usketch-plugin-export` の `exportRegion` に
`includeBackgroundLayers: true` と、このプラグインのレイヤーを `layers` で渡すと入る。

## エクスポート

- `createBgLayerPlugin(options)` — プラグイン本体。`BG_LAYER_PLUGIN_ID` / `BG_LAYER_IDS` / `DEFAULT_BG_LAYER_ORDER`。
- `bgLayerService` / `BgLayerApi` — 上のサービス。
- `colorBackdropKind` / `parseColorParams` — 組み込みの単色。
- `createImageBackdropKind(options)` / `isImageBackdropSrc` / `cssUrl` / `DEFAULT_IMAGE_TILE_SIZE` — 組み込みの画像。
- `BackdropPatternBox` — `world` で敷き詰める柄の箱。
- `parseBackdropSpec` / `resolveBackdrop` / `resolveBackdropAnchor` / `DEFAULT_DIM_COLOR` — spec の読み取り。
- 型: `BackdropSpec` / `BackdropSource` / `BackdropKind` / `BackdropAnchor` / `BackdropRenderContext` / `BackdropExportContext`。
