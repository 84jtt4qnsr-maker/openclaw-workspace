# ループエンジニアリング研究メモ

**日付:** 2026-08-08
**カテゴリ:** AI開発手法 / エージェントワークフロー

## 概要

ループエンジニアリング（Loop Engineering）は、2026年6月にGoogleのAddy Osmaniが定式化した、AIコーディングエージェントの新しい設計パラダイム。

> 「もうコーディングエージェントにプロンプトを打つな。エージェントにプロンプトするループを設計するんだ」
> — Boris Cherny (Anthropic, Claude Code責任者)

## 核心パターン

```
1. 状態を観察
2. 次のアクションを決定
3. ツールで実行・作業
4. 結果を検証
5. 学びを記憶
6. 継続 / 停止 / エスカレーション
```

## 我々（OpenClaw環境）との適合性

| ループ要素 | 我々の実装 |
|---|---|
| ルール定義 | AGENTS.md / SKILL.md |
| Memory層 | /Volumes/SSD storage/zari/ |
| Skills/Connectors | zari-skills リポジトリ |
| Automations | sync.sh |
| Memory永続化 | Dreamingシステム |

## 結論

OpenClaw + 外部脳 + zari-skills の設計は、ループエンジニアリングの概念に自然に沿っている。概念提唱以前から実践していた形になる。

---
*このノートは zari-notes リポジトリに保存され、sync.sh で外部脳と同期されます。*
