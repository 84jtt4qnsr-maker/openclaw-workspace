# Heartbeat tasks

## カテゴリローテーション (知識統合ループ)
週5日(月〜金)で1カテゴリずつローテーション。週次で全カテゴリ再スキャン。

### カテゴリリスト
1. AI/ML Models (Qwen, Llama, Mistral, Gemma, etc.)
2. Dev Tools (Cursor, Claude Code, Codex, etc.)
3. OSS Trends (GitHub trending, new repos)
4. Local LLM Infrastructure (vLLM, Ollama, LM Studio, MLX)
5. OpenClaw Ecosystem (skills, MCP, plugins)

### ルール
- 1回/ハートビート: 1カテゴリのweb_search (freshness: week)
- 月1回: 全カテゴリ再スキャン + MEMORY.md retirement
- MEMORY.md が80行に近づいたら retirement 実行
- 高関連性発見: 即座に zari-notes/ に出力
- 出力は簡潔に。ダイジェストは週次サマリーのみ

### 今週のカテゴリ
- 第1週 (8/4-8/10): Dev Tools → **完了**
- 第2週 (8/11-8/17): OSS Trends
- 第3週 (8/18-8/24): Local LLM Infrastructure
- 第4週 (8/25-8/31): OpenClaw Ecosystem

### blogwatcher スキャン (月1回)
- `/Users/sver/go/bin/blogwatcher scan`
- 新着記事を zari-notes/ に記録
- 関連度高いものは knowledge digest に統合
