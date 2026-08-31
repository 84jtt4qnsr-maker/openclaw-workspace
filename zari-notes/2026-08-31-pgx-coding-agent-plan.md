# PGX 活用プラン — 「置物」からコーディング相棒へ (2026-08-31)

ねがいの Lenovo ThinkStation PGX（NVIDIA DGX Spark の Lenovo OEM / GB10 Grace Blackwell / 128GB ユニファイドメモリ / DGX OS）を、
生成メディア専用機からコーディングエージェント＋常駐推論サーバーに育てる手順書。

## 現状整理

| マシン | 役割 | 状態 |
|--------|------|------|
| Mac (Apple Silicon) | ザリ本体 (OpenClaw) + LM Studio `:1234` (qwen3.6-35b-a3b ほか MLX) | 稼働中 |
| PGX (DGX OS) | Open WebUI / 画像・動画・音楽生成 | 生成系は稼働。LLM サービングとコーディング用途が未整備 |

## 期待値（正直ライン）

- **Claude Code / Codex と同等の仕事はローカルモデルではまだ無理。** 難しい設計・長いエージェントタスクはクラウドに任せる
- PGX の勝ち筋: **①128GB に載る大型 MoE ②並列リクエスト処理（vLLM） ③外に出せないデータ ④ファインチューニング等のバッチ仕事**
- 帯域は約 273GB/s なので「でかい dense を速く」は伸びない。**MoE 一択**

## Phase 1: vLLM を常駐サーバー化（PGX 上）

NVIDIA が DGX Spark 向けの公式手順（playbooks: https://build.nvidia.com/spark ）を出している。
Lenovo PGX も同一プラットフォームなのでそのまま使える。DGX OS は Docker + NVIDIA Container Toolkit 設定済み。

### モデル候補（128GB に収まる MoE）

| モデル | 用途 | メモ |
|--------|------|------|
| Qwen3-Coder-30B-A3B (FP8) | コーディング既定 | active 3B で速い。ツールコール対応 |
| GPT-OSS-120B (MXFP4) | 重い推論・汎用 | 27B dense より速くて賢い置き換え |
| GLM-4.5-Air (106B) | 代替候補 | エージェント用途に強い |

### 起動例（タグ・モデル名は playbook / HF で最新を確認）

```bash
docker run -d --name vllm --restart unless-stopped \
  --gpus all --ipc=host -p 8000:8000 \
  -v ~/models:/root/.cache/huggingface \
  nvcr.io/nvidia/vllm:<最新タグ> \
  vllm serve Qwen/Qwen3-Coder-30B-A3B-Instruct-FP8 \
    --max-model-len 65536 --port 8000
```

- `--restart unless-stopped` で再起動後も常駐
- 動作確認: `curl http://localhost:8000/v1/models`
- LAN から: `curl http://<PGX_IP>:8000/v1/models`（Mac 側から叩けること）
- つまずいたら fallback は llama.cpp の `llama-server`（GGUF、セットアップ最小）

## Phase 2: コーディングエージェント CLI を繋ぐ

OpenCode か Aider を Mac 側（または PGX 上）に入れて、エンドポイントを PGX に向けるだけ。

```bash
# Aider の例
export OPENAI_API_BASE=http://<PGX_IP>:8000/v1
export OPENAI_API_KEY=dummy
aider --model openai/Qwen/Qwen3-Coder-30B-A3B-Instruct-FP8
```

### 腕試し課題（projects/hello-app で）

1. テストを1本追加させる（小タスク）
2. 関数のリファクタ＋テスト維持（中タスク）
3. 小さい新機能を仕様から実装（エージェントタスク）

## Phase 3: ザリ（OpenClaw）と Open WebUI を同じエンドポイントへ

- `sandbox/providers/` に `pgx-coder` プロバイダを追加:
  `endpoint: http://<PGX_IP>:8000/v1`。コード生成・技術検証のルーティング先を LM Studio → PGX に切り替え
- Open WebUI の接続先にも vLLM (`http://localhost:8000/v1`) を追加すれば、生成系とチャットが同じ箱に統合される
- digest ループ（25 クエリ並列）も PGX に向ければ continuous batching で数倍速

## Phase 4: 評価と分担ラインの確定

- 課題3つの結果を growth/ に記録（できたこと・できなかったこと・所要時間）
- 分担表を作る: 「PGX で足りる仕事」vs「Claude Code に出す仕事」
- PGX の IP・ポート・起動コマンドを **TOOLS.md に記録**（現状雛形のままなので）

## 注意点

- GB10 は ARM64。pip で入れるものは ARM 対応を確認（基本は NGC コンテナで回避）
- モデル重量: GPT-OSS-120B ≒ 60〜65GB、Qwen3-Coder-30B FP8 ≒ 30GB。ディスク残量を先に確認
- vLLM は起動時にメモリを確保する。生成系（ComfyUI 等）と同時に動かすなら `--gpu-memory-utilization` を下げて同居させるか、用途で使い分け

## 次のアクション

- [ ] Phase 1: vLLM 起動 → LAN から疎通確認
- [ ] Phase 2: Aider or OpenCode で hello-app 課題1
- [ ] TOOLS.md に PGX 構成を記録
