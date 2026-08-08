# Zari MCP - Model Context Protocol

ザリの MCP サーバー設定。外部記憶（SSD）と連携するためのプロトコル層。

## 構造

```
/Volumes/SSD storage/zari/mcp/
├── config.json          → MCP サーバー設定
├── servers/             → MCP サーバー
│   └── github/          → GitHub MCP サーバー
└── README.md            ← ここ
```

## サーバー一覧

| サーバー | 状態 | 用途 |
|---------|------|------|
| github | ✅ インストール済み | GitHub API |
| filesystem | ⏳ 未設置 | ファイルシステム |
| postgres | ⏳ 未設置 | データベース |
| sqlite | ⏳ 未設置 | ローカルDB |

## 使い方

1. MCP サーバーを起動
2. OpenClaw に設定を登録
3. ツールとして使用可能に

## 設定方法

```bash
# OpenClaw に MCP 設定を登録
openclaw mcp add github --command npx --args -y,@modelcontextprotocol/server-github
```

---

_外部記憶と連携するプロトコル層。_
