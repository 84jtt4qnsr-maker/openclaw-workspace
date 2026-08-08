# Sandbox 設定

## 構成

LM Studio 1インスタンス = 1ポート。モデルを切り替えて運用。

### モデル

| モデル | 用途 |
|--------|------|
| `qwen/qwen3.6-35b-a3b` | テキスト（普段使い・コーディング） |
| `qwen3.6-35b-a3b-mlx-vl-oq8` | マルチモーダル（画像理解） |
| `DavidAU/Qwen3.6-27B-Fusion` | 本格（uncensored、高精度） |

### 切り替えルール

- 画像が添付されている or 画像分析の依頼 → `qwen3.6-35b-a3b-mlx-vl-oq8`
- コード生成・技術検証 → `qwen/qwen3.6-35b-a3b`
- それ以外 → `qwen/qwen3.6-35b-a3b`（デフォルト）
- 複雑な推論・制約なし回答 → `DavidAU-27B-Fusion`

### 設定パラメータ

- **maxTokens**: 32768
- **temperature**: 0.7

### 外部ストレージ

LM Studio モデル保存先: `/Volumes/SSD storage/zari/models/`
sandbox 設定: `/Volumes/SSD storage/zari/sandbox/`
