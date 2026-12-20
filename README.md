# uSketch

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](./CHANGELOG.md)

リアルタイムコラボレーション対応のブラウザベース・ホワイトボードアプリケーション。

すべての機能（ツール・シェイプ・背景・AI・プレゼン等）を統一プラグイン API で実装する、拡張可能なアーキテクチャが特徴。

## Quick start

```bash
# Node.js 26 + pnpm 12 が必要（CI と同じ。pnpm のバージョンは package.json の packageManager で固定）
pnpm install
pnpm dev
```

開発サーバー: http://localhost:4578

## スクリプト

| コマンド | 説明 |
|---------|------|
| `pnpm dev` | 開発サーバー起動 |
| `pnpm build` | 全パッケージのビルド |
| `pnpm test` | 単体テスト実行（Vitest） |
| `pnpm test:e2e` | E2E テスト（Playwright） |
| `pnpm typecheck` | TypeScript 型チェック |
| `pnpm lint` | Biome リント |
| `pnpm format` | Biome フォーマット |
| `pnpm clean` | ビルド成果物の削除 |
| `pnpm changeset` | リリース用 changeset 作成 |

## 主な機能

### 描画・編集
- **Shape plugins**: basic（四角・楕円・三角・ひし形・星・太矢印と、どの向きにも引ける線・矢印。矢じり・破線・点線）, text, sticky, freedraw（交わった線の記録・切りそろえ・グループ化）, image, frame（辺と角のスキン。枠の内側・縁の上・外側に描ける）, connector（実線・破線・点線）, group, portal, counter, wireframe, community-region, board-portal, markdown, embed, card, domain-design（DDD 図）, pdf-import（PDF の全ページ展開）, tabletop（ボードゲームの台・席・置き場とプレイヤー視点）, dice（転がるサイコロとサイコロトレー）
- **Tool plugins**: select（XState 駆動の移動・リサイズ・回転）, pan, map（RPG/ワールドマップの地形ペイント）
- **Background**: grid, dots（線・ドットの色をホストから変えられる）, bg-layer（グリッドの下に敷く単色・画像・ホストが足した柄）
- **3D ビュー**: mode7（Canvas を奥へ傾ける擬似 3D 表示。傾けたまま Shape を選んで動かせる）、elevation（標高の地形。無限生成・ブラシ・3D ではメッシュ）、shape-3d（Shape を地面から立ち上げる・当たり判定）、character（操作キャラ + 追従カメラ・ジャンプ）。描画は CSS 3D レンダラーと、実験中の GPU 3D レンダラー
- **Snap & smart guides**（リサイズ時の正方形・同じサイズへのスナップも）、Undo/Redo（コマンドパターン）、図形の永久削除（Undo・同期・版の復元でも戻らない）
- **実物のホワイトボードの取り込み**: whiteboard-capture（カメラで映した板の線をフリーハンドの線としてボードに取り込む。四隅の検出・正面への補正・線の抽出はブラウザの中で行い、映像は端末の外に出さない）
- **キー割り当て**: プラグイン間のキーの重なりを `ctx.keymap` で検知・解消し、key-settings の HUD パネルで全プラグインのキーを付け替え

### マルチページ
- 1 ボードに複数のページ。ページごとに別の Y.Doc で、開いたページだけ読み込む
- ページごとに入れるプラグインを選べる（プリセット + 1 つずつの足し引き）
- ページごとの公開範囲と読み取り専用のページ。見られないページは一覧から隠れ、サーバーも購読を断る
- HUD のページパネル（追加・名前変更・並べ替え・複製・削除と復元、`Alt+PageUp/Down`）とシェイプのページ間の移動・コピー
- Members・Follow・コメント・発表・エクスポートもページに対応（[マルチページ](https://edv4h.github.io/usketch/docs/ja/guides/multi-page/)）

### コラボレーション
- **Realtime sync**: Cloudflare Durable Objects + Yjs WebSocket（awareness 付き）
- **Offline-first**: y-indexeddb によるローカル永続化、再接続時の自動同期
- **Presence**: ライブカーソル、拡張アバター、follow-me、spatial chat、reactions、whistle
- **Live sessions**: 投票・集合（全員を一つの場所に集める）・答える（まとめるまで答えは本人だけに見える）。途中参加・再接続猶予・ホスト移譲と引き継ぎ・秘密投票。サーバーでも Yjs の共有ドキュメントでも動き、イベント型を足せるフレームワーク
- **Link sharing**: 公開 / 限定公開 + role 管理（owner / editor / viewer）
- **Permissions**: `createApp({ permissions })` で権限の仕組みをつなぐ口。プラグインは `ctx.permissions` で聞き、HUD の操作・設定・パネルは `requires` で権限の無い人から隠れる。CASL のアダプター（`@edv4h/usketch-permissions-casl`）付き
- **Board history**: Git 風のボードのバージョン（サーバーが自動・手動でコミット）。HUD で一覧・差分・プレビュー・復元

### AI ネイティブ
- **Copilot**: ghost shape によるリアルタイム提案
- **Chat / Voice / Image**: LLM ブリッジ経由の NL2Canvas
- **Smart actions**: 選択シェイプに対するコンテキストメニュー

### プレゼンテーション
- **Frame ベースのスライド** + edit / present モード
- Canvas が stage 矩形に縮退する "Canvas flavor" 設計
- スライドサムネイル（minimap 連動）
- マルチページのボードでは、ページをまたいで発表を進める

### エクスポート
- PNG / SVG / JSON（Satori + Canvas）。マルチページのボードでは全ページをまとめて書き出せる

## プロジェクト構成

```
apps/
  web/         — メイン Web アプリ（React 19 + Vite 8）
  server/      — Edge API サーバー（Hono + Cloudflare Workers）
  docs/        — ドキュメントサイト（Astro、GitHub Pages に公開）
  mcp-server/  — MCP サーバー（Claude Code 連携）

packages/
  core/           — plugin API / レイヤーシステム / TransientRegistry
  canvas-engine/  — ビューポート / 座標変換 / minimap
  store/          — Zustand ベースのボードストア
  sync/           — WebSocket provider（awareness + 再接続 + MSG_SESSION チャネル）
  shared/         — 共有型 / shape data model / utilities
  ui/             — 共通 UI コンポーネント
  dom-renderer/ / gpu-renderer/ — 2 系統の描画バックエンド
  css3d-renderer/ — 3D 表示の描画（層を CSS の 3D 変形で傾ける）
  gpu3d-renderer/ — 3D 表示の描画（WebGL2・実験中）
  server-core/    — サーバープラグイン基盤
  presence-motion/  — presence activity の motion（カーソルが図形を回る動き）の形・再生・組み立て（依存なし）
  permissions-casl/ — 権限の口（PermissionProvider / ServerPermissionResolver）に CASL をつなぐアダプター
  demo-permissions/ — デモアプリの権限ルール（apps/web と apps/server で共有、非公開）
  session-protocol/ — ライブ・セッションの client↔server 共通型（型のみ）
  session-voting/   — セッション型「投票」（server / client ペア）
  session-gather/   — セッション型「集合」（全員を一つの場所に集める）
  session-respond/  — セッション型「答える」（お題に答え、まとめで一斉に見せる）
  shape-utils/      — shape プラグイン共通ユーティリティ（bounds / hit-test / resize）
  tool-helpers/     — ツール用 state machine helper（drag / resize / rotate / marquee）
  connector-anchor/ — connector 系の anchor / endpoint / 追従ロジック
  map-icons/        — map プラグインのアイコンセット（データのみ）

plugins/
  80+ plugin（詳細は docs/ を参照）。session（ライブ・セッション基盤）/ map（ワールドマップ）等
```

## 技術スタック

| カテゴリ | 技術 |
|---------|------|
| フレームワーク | React 19 / TypeScript 7 |
| ビルド | Vite 8 / Turborepo / pnpm 12 |
| リント | Biome |
| テスト | Vitest / Playwright |
| 状態マシン | XState 5 / @zag-js/core |
| CRDT | Yjs 13 / y-indexeddb |
| バックエンド | Hono / Cloudflare Workers / Durable Objects / D1 |
| 認証 | Better Auth |
| バージョニング | Changesets |

## アーキテクチャ

- **統一プラグイン API** — すべての機能が `UsketchPlugin` インターフェース
- **レイヤーベース描画** — plugin がレイヤーを登録、コアが描画順を制御
- **コマンドパターン** — Undo/Redo
- **イベントバス** — plugin 間の疎結合通信
- **Edge-First** — Cloudflare Workers + Durable Objects で低コスト運用
- **Offline-First** — Yjs CRDT でローカル動作 + オンライン同期

## ドキュメント

| ドキュメント | 内容 |
|-------------|------|
| [CHANGELOG](./CHANGELOG.md) | リリース履歴 |
| [アーキテクチャ設計書](docs/architecture-v2.md) | 技術設計・パッケージ構成・データモデル |
| [プラグインシステム設計書](docs/plugin-system-design.md) | 統一プラグイン API の詳細 |
| [Third-Party Plugin Authoring](apps/docs/src/content/docs/guides/third-party-plugin.mdx) | 外部パッケージから uSketch を拡張する完全ガイド |
| [`@edv4h/usketch-shape-utils`](packages/usketch-shape-utils/README.md) | shape プラグイン共通ユーティリティ（bounds / hit-test / resize / GPU） |
| [`@edv4h/usketch-plugin-session`](plugins/usketch-plugin-session/README.md) | ライブ・セッション基盤（サーバー権限・投票・イベント型を足せる） |
| [`@edv4h/usketch-permissions-casl`](packages/usketch-permissions-casl/README.md) | 権限の口に CASL をつなぐアダプター（ブラウザとサーバーが同じ JSON のルールで判定） |
| [`@edv4h/usketch-presence-motion`](packages/usketch-presence-motion/README.md) | presence activity の motion の形・再生・組み立て（依存なし、サーバーからも使える） |
| [`@edv4h/usketch-session-protocol`](packages/usketch-session-protocol/README.md) | セッションの client↔server ワイヤ契約（型のみ） |
| [`@edv4h/usketch-session-voting`](packages/usketch-session-voting/README.md) | 最初のセッション型「投票」（server / client ペア） |
| [`@edv4h/usketch-session-gather`](packages/usketch-session-gather/README.md) | セッション型「集合」（誰かが始めると全員がその場所に集まる） |
| [`@edv4h/usketch-session-respond`](packages/usketch-session-respond/README.md) | セッション型「答える」（お題に答え、主催者がまとめると全員の答えが見える） |
| [プロダクト企画書](docs/new-product-proposal.md) | ビジョン・MVP スコープ・ビジネスモデル |
| [ユースケース集](docs/use-cases.md) | 主要ユーザーシナリオ |
| [開発ロードマップ](docs/roadmap.md) | Phase 0〜4 の開発計画と実績 |
| [ポストモーテム](docs/postmortem.md) | v1 プロジェクトの振り返り |

## コントリビューション

### ファイル命名規則
すべての `.ts` / `.tsx` ファイルは **kebab-case**（例: `text-editing-machine.ts`）

### コミットメッセージ
**gitmoji** を使用（例: `✨ feat:`, `🐛 fix:`, `♻️ refactor:`）

### リリース
変更を加えたら changeset を作成:

```bash
pnpm changeset
```

## セキュリティ

脆弱性を発見した場合は [SECURITY.md](./SECURITY.md) の手順に従って報告してください。

## ライセンス

[MIT](./LICENSE)
