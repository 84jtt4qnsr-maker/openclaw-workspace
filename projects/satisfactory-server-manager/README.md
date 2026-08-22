# Satisfactory Server Manager

Satisfactory(PC 版)のマルチプレイ用 **専用サーバー(Dedicated Server)** をホストするための管理アプリです。
ブラウザの管理画面から、**最大接続人数を 4 人超(8 人・16 人など、最大 128)に設定**してホスティングできます。

> なぜ専用サーバーなのか:
> ゲーム内から普通にセッションを立てると上限は 4 人ですが、専用サーバーでは
> `Game.ini` の `MaxPlayers` を書き換えることで上限を引き上げられます。
> このアプリはその設定を GUI から行い、さらに**サーバー起動のたびに自動で再適用**します
> (ゲームのアップデートで設定が初期化される事故を防ぐため)。

## 機能

- Satisfactory Dedicated Server の **インストール / アップデート**(SteamCMD 経由・匿名ログイン)
- サーバーの **起動 / 停止 / 再起動**、クラッシュ時の自動再起動
- **最大接続人数(MaxPlayers)** の設定 — `Game.ini` の
  `[/Script/Engine.GameSession] MaxPlayers=<n>` を安全に編集(他の設定行は保持)
- ゲームポートの変更、追加起動引数
- ブラウザからのリアルタイムログ表示
- 依存パッケージゼロ(Node.js 標準ライブラリのみ)。Windows / Linux 両対応

## 必要なもの

| もの | 補足 |
|---|---|
| Node.js 18 以上 | 管理アプリの実行に使用 |
| SteamCMD | サーバー本体のダウンロードに使用([入手方法](https://developer.valvesoftware.com/wiki/SteamCMD)) |
| 空きディスク約 15GB / メモリ 8GB 以上推奨 | サーバー本体の要件 |

## 使い方

```bash
cd projects/satisfactory-server-manager
npm start
```

ブラウザで <http://127.0.0.1:8080/> を開き:

1. **設定** — インストール先・SteamCMD のパス・最大接続人数(例: 8)を確認して保存
2. **インストール / アップデート実行** — 完了までログを確認(初回は数 GB のダウンロード)
3. **起動** — 起動時に `MaxPlayers` が自動適用されます
4. ゲーム側からは「サーバーへ参加」→ ホストの IP アドレス(ポート既定 7777)で接続し、
   サーバー管理画面でセッションを作成 / ロード

## ポート開放(フレンドがインターネット越しに参加する場合)

ルーターのポートフォワーディングと OS のファイアウォールで以下を開けてください:

- **7777/UDP** — ゲーム本体の通信
- **7777/TCP** — サーバー API(1.0 以降。ゲーム内サーバーマネージャーが使用)

ポートを変更した場合は読み替えてください。LAN 内だけで遊ぶ場合は開放不要です。

## XServer GAMEs(マネージド型)の場合

XServer GAMEs は SSH・コンソールが使えないマネージド型サービスのため、
スクリプトではなく**ゲームパネルのファイルマネージャ**で設定します:

1. ゲームパネルでサーバーを停止
2. ファイルマネージャで `satisfactory/FactoryGame/Saved/Config/LinuxServer/Game.ini` を開く
3. 末尾に以下を追記(ファイルが無ければ新規作成)して保存:
   ```ini
   [/Script/Engine.GameSession]
   MaxPlayers=8
   ```
4. サーバーを起動

再起動時の自動アップデートで設定が初期化された場合は、同じ編集を再度行う。

## 公式 Satisfactory イメージを使う場合(XServer VPS for Game など)

VPS 側で公式の Satisfactory アプリイメージを使っている場合、サーバー本体は導入済みなので、
4人超設定だけを行う専用スクリプト `scripts/set-maxplayers-official.sh` を使います:

```bash
# VPS に SSH(またはコンソール)で root ログインし、スクリプトを置いて:
bash set-maxplayers-official.sh 8   # ← 最大人数
```

Game.ini の場所を自動検出し、MaxPlayers を書き換えてサーバー
(`satisfactory-server.service`)を再起動します。何度実行しても安全(冪等)です。

> 注意: 公式イメージはサーバー再起動時に自動アップデートが走ります。
> アップデートで設定が初期化された場合は、このスクリプトをもう一度実行してください。

> **動作確認済み(2026-08)**: XServer VPS for Game の Satisfactory イメージで、
> `Game.ini`(`/home/steam/Satisfactory/FactoryGame/Saved/Config/LinuxServer/Game.ini`)に
> MaxPlayers を書き込み → `satisfactory-server.service` 再起動で、ゲーム内の人数表記が
> 8 人になることを確認。SSH がパスワード認証拒否の場合は、パネルのシリアルコンソールから
> `printf 'PermitRootLogin yes\nPasswordAuthentication yes\n' > /etc/ssh/sshd_config.d/00-local.conf && systemctl restart ssh`
> で開通できる。
> なお **XServer GAMEs(マネージド型)では Game.ini を編集しても反映されなかった**(管理
> システム側で固定されている模様)。4人超が目的なら VPS 系プランを選ぶこと。

## VPS でホストする場合(XServer VPS など・Ubuntu)

Ubuntu の VPS なら、同梱のスクリプトで一括セットアップできます:

```bash
# VPS に SSH ログイン後、このプロジェクト一式を置いて:
sudo bash scripts/setup-ubuntu.sh
```

スクリプトは Node.js 22 / SteamCMD の導入、`config.json` の生成、
管理アプリの systemd サービス化(`satisfactory-manager.service`、OS 再起動後も自動起動)まで行います。

管理画面には認証がないため、VPS ではポート公開せず **SSH トンネル**で開いてください:

```bash
# 手元の PC で実行
ssh -L 8080:127.0.0.1:8080 root@<VPSのIP>
# → ブラウザで http://127.0.0.1:8080/
```

XServer VPS の場合は、パネルの「パケットフィルター設定」で
**TCP 7777, 8888 / UDP 7777, 15000, 15777** を許可してください
(公式 Satisfactory イメージと同じポート構成です)。

メモリ 8GB プランでも動きますが、工場が大きくなるとメモリを使うため、
スワップ 8GB の追加を推奨します(手順はスクリプト完了時に表示されます)。

## 設定ファイル

アプリの設定は `config.json`(初回保存時に生成)に保存されます。主なキー:

| キー | 既定値 | 説明 |
|---|---|---|
| `serverDir` | `C:\SatisfactoryServer`(Windows)/ `./server`(Linux) | サーバー本体のインストール先 |
| `steamcmdPath` | `steamcmd(.exe)` | SteamCMD のパス(PATH が通っていればそのまま) |
| `maxPlayers` | `8` | 最大接続人数(1〜128) |
| `applyMaxPlayersOnStart` | `true` | 起動のたびに Game.ini へ再適用 |
| `gamePort` | `7777` | ゲームポート |
| `autoRestart` | `true` | クラッシュ時に自動再起動 |
| `extraArgs` | `[]` | 追加起動引数(例: `["-multihome=0.0.0.0"]`) |
| `managerPort` / `managerHost` | `8080` / `127.0.0.1` | 管理画面の待ち受け。LAN の他 PC から開くなら `managerHost` を `0.0.0.0` に |

> 注意: 管理画面には認証がありません。`managerHost` を `0.0.0.0` にする場合は
> 信頼できる LAN 内のみで使い、インターネットへ直接公開しないでください。

## 人数を増やすときの注意

- 上限を上げるほど CPU・メモリ・回線(特に上り)の負荷が増えます。
  8 人前後までは一般的な PC で快適、それ以上はスペックと相談してください。
- 大人数はゲームの公式サポート範囲(4 人)を超えるため、
  同期のずれや不具合が起きる可能性があります。

## テスト

```bash
npm test
```

## 参考: 専用サーバーを立てずに 4 人超にしたい場合

ホストになるプレイヤー自身のクライアント側 `Game.ini`
(Windows: `%LOCALAPPDATA%\FactoryGame\Saved\Config\WindowsNoEditor\Game.ini`)に
同じ `[/Script/Engine.GameSession] MaxPlayers=<n>` を追記する方法もありますが、
ホストがゲームを閉じるとセッションが終わるため、常時ホストするなら専用サーバー方式(本アプリ)を推奨します。
