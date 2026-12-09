# @edv4h/usketch-plugin-animation

発表（プレゼン）用のキーフレームアニメーション。スライド（フレーム）の中の Shape に「登場・強調・退場」の効果を付け、発表モードで → を押すたびに順に再生する。

- データは Shape ごとの `x-animation`（スライド内の順番は fractional index の `order`）。ストアには書かず、再生中の見た目はコアの `ctx.renderOverrides`（描画だけの上書き）に流す。
- 発表プラグインには `slideStepService` でステップ数を足す。発表プラグインがステップを進めると `showStep` が呼ばれる。
- UI は HUD だけ: 選択中の Shape の効果・向き・開始（クリック時 / 直前と同時 / 直前の後）・長さ・遅れ、スライドのプレビュー、順番の入れ替え、「このスライドの順番」パネル。編集中はステップ番号のバッジを出す。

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
    kind: "entrance",            // "entrance" | "emphasis" | "exit" | "custom"
    preset: "fade-in",
    trigger: { kind: "step", order: "a0", start: "click", delay: 0 }, // start: "click" | "with" | "after"
    duration: 500,               // ms
    tracks: { opacity: [{ t: 0, v: 0, ease: "ease-out" }, { t: 500, v: 1 }] }, // dx / dy / rotate / scale / opacity
  }],
}
```

始まる前は最初のキーの値、終わった後は最後のキーの値のまま。複数のクリップは dx/dy/rotate を足し、scale/opacity を掛ける。親が動くと子も一緒に動く。

## まだ無いもの

記録モード・キーフレームのタイムライン編集・発表全体のタイムライン、見る人（follow している人）への再生の配信、CSS 3D / GPU 3D レンダラーでの不透明度・拡大の描画（位置は動く）。
