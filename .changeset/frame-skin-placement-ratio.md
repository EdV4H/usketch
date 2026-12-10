---
"@edv4h/usketch-plugin-shape-frame": minor
---

額縁の `placement` に 0〜1 の数も渡せるようにする。縁の幅のうち枠の外に出す割合で、線が帯の真ん中にない絵柄 (例: 帯の外側寄りに縄がある額縁) でも、線を枠の縁に重ねられる。`inside` は 0、`center` は 0.5、`outside` は 1 と同じ。割合を求める `frameSkinOutsideShare` も export する。
