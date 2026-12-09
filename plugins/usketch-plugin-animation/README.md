# @edv4h/usketch-plugin-animation

発表（プレゼン）用のキーフレームアニメーション。スライド（フレーム）の中の Shape に「登場・強調・退場」の効果を付け、発表モードで → を押すたびに順に再生する。どのスライドにも入っていない Shape は「ページ全体」の場面として、タイムラインやプレビューで同じように再生できる（発表の → では動かない）。

- **カメラ**（`type: "camera"`、HUD の「カメラを追加（今の画面）」）: 縦横比を固定した枠で、発表で画面に映す範囲を決める。ページにカメラがあると、ページ全体が 1 本のタイムラインになり、各カメラが → で止まる場所になる（カメラの後に並んだアニメはそのカメラで再生。フレームはただの図形）。発表プラグインはスライドの代わりにカメラを順に歩き、余白なしで寄せる。カメラは編集中は点線の枠、再生・発表中は見えない。縦横比（16:9 / 4:3 / 1:1 / 9:16）と移動の長さは HUD の「カメラ（選択中）」で変える。順番は「順番を前へ / 後ろへ」でカメラをまたいで動かせる。
- カメラが無いページでは、スライド（フレーム）ごとに区切る（スライドの外は「ページ全体」）。
- データは Shape ごとの `x-animation`（スライド内の順番は fractional index の `order`）。ストアには書かず、再生中の見た目はコアの `ctx.renderOverrides`（描画だけの上書き）に流す。
- 発表プラグインには `slideStepService` でステップ数を足す。発表プラグインがステップを進めると `showStep` が呼ばれる。
- UI は HUD だけ: 選択中の Shape の効果・向き・開始（クリック時 / 直前と同時 / 直前の後）・長さ・遅れ、プレビュー、順番の入れ替え、「アニメの順番」パネル。編集中はステップ番号のバッジを出す。
- **発表のタイムライン**（HUD のサイドパネル、操作「発表のタイムラインを開く」）: 発表全体を 1 本の時間軸に並べる。スライドごとの行（斜線 = カメラの移動）、選んだスライドは Shape ごとの行、▼ = → を待つところ、再生位置。目盛りのクリックでその時点を表示、▶ で通し再生（▼ で止めるか選べる）、棒のドラッグで遅れ、右端で長さを変える（undo 可）。保存はせず、`x-animation` から毎回組み立てる（`buildDeckTimeline`）。

## 使い方

```ts
import { createPresentationPlugin } from "@edv4h/usketch-plugin-presentation";
import { createAnimationPlugin } from "@edv4h/usketch-plugin-animation";

const app = await createApp({
  plugins: [
    createPresentationPlugin({ getMode }),
    createAnimationPlugin(), // isSlide（既定は frame）、追加プリセット、stepBadges を渡せる
  ],
});

// ホストから操作する
import { getAnimationApi } from "@edv4h/usketch-plugin-animation";
const api = getAnimationApi(app.services);
api?.applyPreset(["shape-1"], "slide-in", { direction: "left", start: "after" });
api?.preview("frame-1");
```

## データ（`x-animation`）

```ts
{
  v: 1,
  clips: [{
    id: "…",
    kind: "entrance",            // "entrance" | "emphasis" | "exit" | "custom" | "camera"（カメラの止まる場所。duration = 移動の長さ）
    preset: "fade-in",
    trigger: { kind: "step", order: "a0", start: "click", delay: 0 }, // start: "click" | "with" | "after"
    duration: 500,               // ms
    tracks: { opacity: [{ t: 0, v: 0, ease: "ease-out" }, { t: 500, v: 1 }] }, // dx / dy / rotate / scale / opacity
  }],
}
```

始まる前は最初のキーの値、終わった後は最後のキーの値のまま。複数のクリップは dx/dy/rotate を足し、scale/opacity を掛ける。親が動くと子も一緒に動く。

## まだ無いもの

記録モード・キーフレームの編集、タイムラインで ▼ をまたいで棒を動かす（今はステップ内の遅れだけ）、見る人（follow している人）への再生の配信、CSS 3D / GPU 3D レンダラーでの不透明度・拡大の描画（位置は動く）。
