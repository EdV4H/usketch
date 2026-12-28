# @edv4h/usketch-plugin-session

## 0.4.9

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-sync@1.8.2

## 0.4.8

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-sync@1.8.1

## 0.4.7

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-sync@1.8.0

## 0.4.6

### Patch Changes

- Updated dependencies [1b665c3]
- Updated dependencies [bf7d536]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-sync@1.7.0

## 0.4.5

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [92170c5]
- Updated dependencies [c948cc4]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-sync@1.6.0

## 0.4.4

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0

## 0.4.3

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0

## 0.4.2

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0

## 0.4.1

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0

## 0.4.0

### Minor Changes

- b01b7f0: 主催者の引き継ぎ (`claimHost`) を足した。主催者がいないあいだ (サーバーは接続が切れている、Yjs の転送は `presence` にいない) だけ、ほかの人が主催者になれる。前の主催者は戻ってきても参加者のまま。Yjs の転送では、主催者が `presence` から消えて `hostAwayMs` (既定 10 秒) たってから通し、ログに `host` の行を足す。同時に押したら先の人が主催者になる。主催者が離れるときは、いまいる人のうちいちばん早く入った人を跡継ぎとしてログに書く。カードの `ctx.claimHost()` も足した。

### Patch Changes

- Updated dependencies [b01b7f0]
  - @edv4h/usketch-session-protocol@0.4.0

## 0.3.0

### Minor Changes

- 3bcacb7: セッションを、セッションサーバーの無いボードでも動かせるようにしました。Yjs で同期するボード (y-websocket のホスト・ローカルのボード) でも、同じセッションの型が全員の端末で動きます。
  
  - plugin-session: `createYjsSessionClient({ doc, userId, types, presence? })`。セッションを共有ドキュメントに追記型のログとして置き、各端末が型の `reduce` でたたみ込むので、同時の操作も上書きし合いません。サーバーが無いので `secret` は隠せません
  - plugin-session: `createSessionPlugin({ client })` で任意の転送を渡せます (ホストが持ち、プラグインは破棄しない)
  - plugin-session: `getSessionApi(services)`。HUD を描かないホストが自分の UI からセッションを作る・操作する口
  - plugin-session: `ClientSessionType.attach(ctx)`。型が状態に合わせて副作用 (カメラを動かすなど) を持てます。`renderCard` / `renderCreateForm` は省けるようになり、省いた型は HUD パネルに出ません。どの型も描かないときはパネル自体を出しません
  - session-protocol: `ServerSessionType.requiresServer(config)`。サーバーでしか動かせない型 (秘密の投票など) を示し、Yjs の転送では作れません
  - session-voting: 秘密の投票は `requiresServer` で Yjs の転送では作れないようにしました

### Patch Changes

- Updated dependencies [3bcacb7]
  - @edv4h/usketch-session-protocol@0.3.0

## 0.2.18

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0

## 0.2.17

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0

## 0.2.16

### Patch Changes

- Updated dependencies [4a0ff52]
- Updated dependencies [8ff6829]
- Updated dependencies [1884f5a]
- Updated dependencies [2f8aab7]
- Updated dependencies [1db8c0c]
- Updated dependencies [34232b1]
- Updated dependencies [458decc]
- Updated dependencies [b86508c]
- Updated dependencies [77babb1]
- Updated dependencies [572a76b]
- Updated dependencies [3c434bc]
- Updated dependencies [4846cdc]
- Updated dependencies [7b1ec3c]
- Updated dependencies [cf04198]
- Updated dependencies [5916c16]
- Updated dependencies [b41ea96]
- Updated dependencies [d0635ab]
  - @edv4h/usketch-shared@4.25.0
  - @edv4h/usketch-sync@1.5.0

## 0.2.15

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [eb20881]
- Updated dependencies [fff9073]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-sync@1.4.0

## 0.2.14

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0

## 0.2.13

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0

## 0.2.12

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0

## 0.2.11

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0

## 0.2.10

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0

## 0.2.9

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0

## 0.2.8

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0

## 0.2.7

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0

## 0.2.6

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0

## 0.2.5

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0

## 0.2.4

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0

## 0.2.3

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0

## 0.2.2

### Patch Changes

- Updated dependencies [06f3ef8]
  - @edv4h/usketch-sync@1.3.0

## 0.2.1

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0

## 0.2.0

### Minor Changes

- 0b30d54: ライブ・セッション基盤 Phase 2: クライアント投票プラグイン（HUD UI）＋旧 voting 廃止

  Phase 1 のサーバー権限セッション基盤を、実際にブラウザで使えるクライアントプラグインとして公開。UUI は方針どおり Control HUD に登録（独自ツールバー/パネルは作らない）。
  - 新パッケージ `@edv4h/usketch-plugin-session`: `createSessionPlugin({ wsProvider, userId, boardId })`。
    - `session-client`: `MSG_SESSION` チャネル（`sendSession`/`onSession`）をラップし、公開 `SessionView` と自分の private state をローカルミラー。接続/再接続時に自動 `sync`（途中参加・再接続で現状態へ追従）。サーバーが権威なので UI は intent 送信＋再描画のみ。
    - HUD パネル「セッション」: 投票作成フォーム（質問・最大4選択肢・秘密投票・複数選択、各項目にラベル/placeholder）、進行中投票のライブ tally バー、自分の投票ハイライト。
    - host の投票ライフサイクル: 「締める」= 集計を締切（結果は締切表示で残す）、締切後に「終了」= 全員のパネルから削除。`session-protocol` に host 専用 `end` メッセージを追加（サーバーが `ended` を配信してセッションを除去）。
    - UI は HUD パネルに一本化。汎用アクション（`ctx.actions`）はラベル無しの入力列になり多項目フォームには不向きなため、create アクションは登録しない。
    - スタイルはアプリのデザイントークン（`--bg-*`/`--fg-*`/`--border-*`/`--u-1` 等の CSS 変数）で構成し、Control HUD にライト/ダーク両対応で馴染む。host でないカードには「主催: … ／ あなた: …」を表示して権限の所在を明示（anonymous 接続などの取り違えを可視化）。
    - `wsProvider` 無し（ローカルボード）ではサーバー権限が前提のため no-op。
  - web(apps/web): cloud board で `createSessionPlugin` を登録。
  - `@edv4h/usketch-plugin-voting`: `createVotingPlugin` を `@deprecated` 化（blind-relay で永続状態を持たず重複回避・遅参不可のため）。web からは未登録。

  クライアントミラーの単体テスト10件（state/private/ended/error 適用・sync-on-connect・送信フレーム）。

- 03a3345: ライブ・セッション基盤を「**汎用フレームワーク ＋ 外部イベント型**」構成に

  Canvas 上で他ユーザーに「イベント」を発生させる共有インタラクティブ・セッションを、
  特定の活動（投票）を焼き込まず、**基盤に各自がイベント型を足せる**設計にした。サーバー
  権限モデルなので、イベント型は **サーバー部（`ServerSessionType`）＋ クライアント部（UI
  登録）のペア**として1パッケージにまとめる（tldraw の ShapeUtil 登録を両層でやる形）。
  - `@edv4h/usketch-session-protocol`: 封筒を**型非依存**に汎用化（`SessionType = string`、
    `public`/private `data`/`action`/`config` は `unknown`）。サーバー拡張契約
    `ServerSessionType`（init/reduce/privateFor/close ＋ 自己記述する `type` id）をここへ移設。
  - `@edv4h/usketch-plugin-session`: **フレームワーク化**。汎用 `session-client`（`act` 中心・
    投票非依存）＋ HUD パネルの外枠＋クライアント型レジストリ。`createSessionPlugin({ types })`
    に登録された各 `ClientSessionType`（`renderCard`/`renderCreateForm`）へ描画を委譲。基盤は
    もう voting を知らない。`SessionManager` は型レジストリを注入で受け取る。
  - 新パッケージ `@edv4h/usketch-session-voting`: 投票を**最初の外部イベント型**として実装。
    `./server`（`votingServerType`）と `./client`（`votingClientType`）の2エントリで、
    `apps/server` と `apps/web` がそれぞれ import。サーバーバンドルに React は入らない。
  - `@edv4h/usketch-plugin-voting`: 旧 blind-relay 実装は引き続き `@deprecated`。

  新しいイベント型（チュートリアル/カードゲーム）は、この基盤に `ServerSessionType` ＋
  `ClientSessionType` のペアを1パッケージ足すだけで追加できる。既存の投票の挙動・単体テスト
  （サーバー13・クライアント10）は不変。

### Patch Changes

- Updated dependencies [6a1e9b9]
- Updated dependencies [0b30d54]
- Updated dependencies [03a3345]
  - @edv4h/usketch-session-protocol@0.2.0
  - @edv4h/usketch-sync@1.2.0
