# @edv4h/usketch-plugin-whiteboard-capture

実物のホワイトボードをカメラで映し、書いてある線を uSketch のボードに**フリーハンドの線**として取り込むプラグイン。

- 板の四隅を見つける（[scanic](https://github.com/marquaye/scanic)、取り込みを始めたときに読み込む）→ 枠の外側を拾ったら内側へ寄せる
- 正面から見た絵に直す（射影変換）→ 明るさのムラ・反射を引いてインクだけを抜き出し、黒・赤・青・緑に分ける
- 細線化して線をたどり、太さと色の付いた線にする
- 板の前に立っている人・腕は「太すぎる塊＝線ではない」として外す
- **映像はこの端末の中だけで処理する**（同期に載るのは線だけ）

今は「今の板を取り込む」ボタンで 1 回ずつ取り込む。書き足し・消しを追うリアルタイム取り込みと、AI で文字・付箋・図形に直す清書は次の段階で入る。

## 使い方

```ts
import { createWhiteboardCapturePlugin } from "@edv4h/usketch-plugin-whiteboard-capture";

createApp({
	plugins: [
		createFreedrawPlugin(), // 線を描く
		createFramePlugin(), // 取り込み枠
		createWhiteboardCapturePlugin(),
	],
});
```

HUD の「ホワイトボードをカメラで取り込む」でサイドパネルが開き、カメラが起動する。

1. 「ボードを探す」（見つからないときは「角を手で置く」）。角はドラッグで直せる
2. 「今の板を取り込む」。最初の 1 回で画面の真ん中に取り込み枠（フレーム）ができ、その中に線が入る
3. もう一度押すと、前に取り込んだ線を今の板の線に入れ替える（Undo 1 回で戻る）。ボード側で印を外した線（`x-whiteboard-capture` なし）は入れ替えない
4. 取り込み枠を選んでから押すと、その枠に取り込む。「次は新しい枠に」で別の枠を作る

HUD の設定: ボードの縦横比（新しい枠の形）、線とみなす濃さ、短い線を捨てる長さ。

## ホストから使う

```ts
import { getWhiteboardCaptureApi } from "@edv4h/usketch-plugin-whiteboard-capture";

const api = getWhiteboardCaptureApi(app.services);
await api?.startCamera();
await api?.detectCorners();
const result = await api?.captureOnce(); // { captureId, frameId, lines, createdFrame }
```

画像処理は DOM を使わない純関数として export している（`processBoardFrame` / `extractInk` / `vectorizeInk` / `refineCorners` など）。`BoardStore` を受け取る `captureBoard(store, commands, input)` で、カメラ以外の画像からも取り込める。

## データ

- 取り込み枠: `frame` Shape。`x-whiteboard-capture-target: { captureId, aspect }`
- 取り込んだ線: `freedraw` Shape（ペン `felt`、枠の子）。`x-whiteboard-capture: { captureId }`
