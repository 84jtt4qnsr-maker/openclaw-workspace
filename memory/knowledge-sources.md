# knowledge-sources.md — 参考リポジトリ一覧

OpenClaw 先駆者たちの知見をまとめたリポジトリ一覧。

## 🧠 メモリ設計

| リポジトリ | 内容 |
|---|---|
| [openclaw-memory-blueprint](https://github.com/xTony-kpl/openclaw-memory-blueprint) | メモリプロモーションルール設計。daily note → durable state の昇格基準 |
| [Memory Optimizer Skill](https://gist.github.com/theclawdaddy/fc28bb9452a7868d97c53717dd76d076) | 自動メモリメンテ（dream cycle + morning brief）。3層アーキテクチャの運用パターン |
| [openclaw-agent-optimize](https://github.com/phenomenoner/openclaw-agent-optimize) | モデルルーティング、コンテキスト管理、並列オーケストレーションのスキル |

## ⚡ 最適化

| リポジトリ | 内容 |
|---|---|
| [openclaw-optimization-guide](https://github.com/OnlyTerp/openclaw-optimization-guide) | 33パートの包括的ガイド（372⭐）。速度・メモリ・コンテキスト・モデル選択 |
| [openclaw-cost-optimizer](https://github.com/urbansupplyposh-blip/openclaw-cost-optimizer) | 12セクションのコスト最適化。モデルルーティング階層、prompt caching、セッション hygiene |
| [awesome-openclaw-usecases](https://github.com/hesamsheikh/awesome-openclaw-usecases) | コミュニティ実例コレクション。実際に何に使われてるか |

## 🛡️ セキュリティ

| リポジトリ | 内容 |
|---|---|
| [openclaw-security-practice-guide](https://github.com/slowmist/openclaw-security-practice-guide) | OpenClaw 向けのセキュリティ実践ガイド。エージェント支援デプロイワークフロー付き |
| [openclaw-security-guard](https://github.com/2pidata/openclaw-security-guard) | CLI scanner + live dashboard。シークレット検出、プロンプトインジェクションスキャン |
| [OpenClaw CVE Tracker](https://github.com/jgamblin/OpenClawCVEs/) | コミュニティ管理のCVEトラッカー |

## 📝 ワークスペース設計

| リポジトリ | 内容 |
|---|---|
| [OpenClaw Setup Repository](https://github.com/ucsandman/OpenClaw-Setup) | パワーユーザーの実際のワークスペース例。階層型メモリ、瞑想プロンプト、ツール設定 |
| [Community Wiki Tips](https://gist.github.com/Jinzizhisir/d238b0d5f737b02d3a0ebd9416568444) | コミュニティ共有のTips。SOUL.md改善、メモリ整理、セッションショートカット |
| [CrewClaw SOUL/AGENTS Guide](https://crewclaw.com/blog/openclaw-soul-md-agents-md-guide) | 5つの制作準備済みテンプレート。ワークスペースファイル設計の完全ガイド |

## 🎥 ビデオ

| 動画 | 内容 |
|---|---|
| [ClawdBot Explained in 5 Min](https://www.youtube.com/watch?v=_6D4shWDnEc) | 入門。何で、リスクは、どう向き合うか |
| [OpenClaw Full Tutorial](https://www.youtube.com/watch?v=n1sfrc-RjyM) | 1時間講座。インストール〜hooks〜TUI〜スキル〜マルチチャンネル |
| [Master OpenClaw in 30 Min](https://www.youtube.com/watch?v=ji_Sd4si7jo) | Google Workspace統合、メモリ深掘り、5つの実用例 |
| [OpenClaw After 50 Days](https://youtu.be/NZ1mKAWJPr4) | パワーユーザーの50日間。20のワークフロー |

## 💡 重要な知見（ザリに適用済み）

### SOUL.md 改善（2026コミュニティ調査 #1）
> Boundaries に「信頼された環境での完全出力」ルールを追加。APIキーやトークンの隠蔽を防ぐ。

### メモリ設計ベストプラクティス
- MEMORY.md は **100行以内**。超えたら `memory/` 下に移動
- `warm_memory` ブロックは「全会話の80%以上で真な事実」だけ
- Dreaming は昇格のみ。retirement は手動
- Bootstrapファイルの肥大化が最大のコスト要因（20K+ トークン/メッセージ）

### モデルルーティング階層
| Tier | モデル | 用途 |
|---|---|---|
| 1 | Gemini Flash Lite | 簡単な検索、挨拶 |
| 2 | Haiku / GPT-4o-mini | 中間タスク、要約 |
| 3 | Sonnet / Kimi K2.5 | 複雑な推論、コーディング |
| 4 | Opus | 最重要、最高品質 |

### コスト最適化チェックリスト
- `/status` → コンテキスト>60%? → `/compact` or `/new`
- ハートビート頻度 → 55分にできるか?
- 高コストモデルで簡単なタスク? → ルートし直し
- 1,000トークン超のツール出力 → 要約してから保存
- thinkingモード → 日常タスクはオフ

---

*2026-08-08 ねがいさんの指示で統合。定期的に更新する。*
