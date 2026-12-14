---
"@edv4h/usketch-plugin-whiteboard-capture": minor
---

feat: 新しいプラグイン `@edv4h/usketch-plugin-whiteboard-capture`。実物のホワイトボードをカメラで映し、書いてある線をフリーハンドの線として取り込む。四隅の検出（scanic）と枠の内側への補正、射影変換、インクの抽出と 4 色の色分け、細線化による線への変換、人・腕の除去をすべてブラウザの中で行い、映像は端末の外に出さない。今は「今の板を取り込む」で 1 回ずつ取り込み、取り込み枠の中の前回の線と入れ替える（Undo 1 回）。HUD のサイドパネル（映像と四隅の調整）・アクション・設定・状態表示と、ホスト向けの `getWhiteboardCaptureApi` を持つ。
