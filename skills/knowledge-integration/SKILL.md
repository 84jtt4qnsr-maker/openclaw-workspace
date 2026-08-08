---
name: knowledge-integration
description: "Periodic knowledge discovery loop: search trends, evaluate relevance, integrate into zari-notes and MEMORY.md. Use for daily/weekly knowledge gathering, trend tracking, and automatic fold-in."
metadata:
  {
    "openclaw":
      {
        "emoji": "🧠",
      },
  }
---

# Knowledge Integration Loop

Automated knowledge discovery and integration. Searches trends, evaluates relevance, and folds findings into `zari-notes` and `MEMORY.md`.

## Trigger

- Manual: `knowledge-integration --daily` or `--weekly`
- Heartbeat: rotate through categories every ~6h
- On-demand: user asks about trends or new tools

## Categories (search priorities)

1. **AI/ML Models** — Qwen系、Llama系、新アーキテクチャ、モデル最適化
2. **Dev Tools** — コーディングエージェント、MCP、フレームワーク、IDE
3. **OSS Trends** — GitHub trending、注目プロジェクト、新OSS
4. **Infrastructure** — ローカルLLM運用、MLX/VMX、GGUF、モデルサービング
5. **OpenClaw Ecosystem** — 新スキル、コミュニティ知見、ベストプラクティス

## Workflow

### Step 1: Collect

```
web_search(query, count: 5-10, freshness: "week" or "month")
web_search(query_ja, count: 5, language: "ja")
```

- 英語と日本語の両方で検索（日本語はコミュニティ知見に強い）
- freshness: 日次は `week`、週次は `month`
- 既存の `blogwatcher` スキルと併用可能（RSS更新チェック）

### Step 2: Evaluate

For each finding, assess:

| Criteria | Pass Condition |
|---|---|
| 関連性 | 我々の関心領域（ローカルLLM、OpenClaw、開発ツール）に合う |
| 新しさ | 既知の情報ではないか（zari-notesの既存ノートと重複チェック） |
| 実用性 | 即座に活用できるか、または将来の参考になるか |
| 信頼性 | 信頼できるソースか（公式ドキュメント、信頼できる技術者） |

### Step 3: Integrate

**High relevance + High novelty** → `zari-notes/` に詳細ノートを作成
- ファイル名: `YYYY-MM-DD-{topic-slug}.md`
- 内容: 概要、出典、関連性、アクションアイテム

**Medium relevance** → 日次ダイジェストに含めるのみ
- MEMORY.md に1行で記録

**Low relevance** → スkip（ただし「今後注目」フラグ付きで記録）

### Step 4: Fold-in to MEMORY.md

- 重要な知見は MEMORY.md の最新エントリーに追加
- **100行制限**: 古いエントリーは `memory/` サブファイルに移動
- MEMORY.md に追加する場合は既存の行数を確認してから

### Step 5: Output

**日次ダイジェスト**（`--daily`）:
```
🧠 Daily Knowledge Digest — {date}

🔥 Hot (high relevance + novelty):
- {topic}: {summary}

📊 Noted (medium relevance):
- {topic}: {summary}

📌 Watch (low relevance, future interest):
- {topic}: {summary}
```

**週次レビュー**（`--weekly`）:
- 今週の変化をトラッキング
- 前週からの差分
- 注目トピックの深掘り提案
- MEMORY.md の整理提案（retirement対象の特定）

## Memory Management

### zari-notes 構造
```
zari-notes/
├── loop-engineering-research-2026-08-08.md
├── {topic}-{date}.md
└── ...
```

### MEMORY.md 更新ルール
- 1行: `- **{date}** {category}: {key insight}`
- 重要エントリーは詳細を `memory/{date}-{topic}.md` に分離
- MEMORY.md が90行に近づいたら retirement を実行

### retirement 手順
1. MEMORY.md の全エントリーをスキャン
2. 3週間以上前のエントリーを評価
3. すでに zari-notes に詳細がある → 削除可能
4. 重要な教訓は memory/ サブファイルに移動
5. 100行以内を維持

## Search Templates

### AI/ML Models
```
web_search("new LLM model release 2026", count: 10, freshness: "week")
web_search("ローカル LLM モデル おすすめ 2026", count: 5, language: "ja")
```

### Dev Tools
```
web_search("AI coding agent new feature 2026", count: 10, freshness: "week")
web_search("MCP server 新機能 OSS", count: 5, language: "ja")
```

### OSS Trends
```
web_search("github trending AI machine learning this week", count: 5)
web_search("GitHub trending repository developer tools", count: 5)
```

### Infrastructure
```
web_search("local LLM inference optimization GGUF MLX 2026", count: 5, freshness: "month")
web_search("ローカル LLM サービング 最適化", count: 5, language: "ja")
```

### OpenClaw Ecosystem
```
web_search("openclaw skill new community", count: 5, freshness: "month")
web_search("openclaw best practice 2026", count: 5)
```

## Cost Control

- 1日あたりの検索: 5-8クエリ（カテゴリ数に応じて調整）
- 週次: 10-15クエリ
- freshness: 日次は `week`、週次は `month` でコスト抑制
- 重複チェックは zari-notes の git log で実施
- 重要でない結果は即skip（深く掘らない）

## Notes

- このスキルは OpenClawのAGENTS.mdから自動参照される
- ハートビートで定期実行する場合、MEMORY.mdに最終実行日を記録
- `blogwatcher` と併用: RSSで記事検知 → このスキルで評価・統合
- 出力は zari-notes にコミット + sync.sh で外部脳に同期
