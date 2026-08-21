#!/usr/bin/env bash
# Satisfactory Server Manager — Ubuntu VPS 用セットアップスクリプト
# (XServer VPS の Ubuntu 24.04 / 22.04 イメージで動作確認を想定)
#
# やること:
#   1. Node.js 22 のインストール(未導入または v18 未満の場合)
#   2. SteamCMD のインストール(/opt/steamcmd)
#   3. アプリ設定 config.json の生成(サーバー本体は /opt/satisfactory-server)
#   4. 管理アプリを systemd サービス化(satisfactory-manager.service)
#
# 使い方(root で実行):
#   sudo bash scripts/setup-ubuntu.sh
#
# 完了後、手元の PC から SSH トンネルで管理画面を開く:
#   ssh -L 8080:127.0.0.1:8080 <ユーザー>@<VPSのIP>
#   → ブラウザで http://127.0.0.1:8080/

set -euo pipefail

if [[ $(id -u) -ne 0 ]]; then
  echo "root で実行してください: sudo bash $0" >&2
  exit 1
fi

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STEAMCMD_DIR=/opt/steamcmd
SERVER_DIR=/opt/satisfactory-server
SERVICE_NAME=satisfactory-manager

echo "==> パッケージを更新中…"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates lib32gcc-s1 tar xz-utils

echo "==> Node.js を確認中…"
NEED_NODE=1
if command -v node >/dev/null 2>&1; then
  NODE_MAJOR=$(node -e 'console.log(process.versions.node.split(".")[0])')
  if [[ "$NODE_MAJOR" -ge 18 ]]; then
    NEED_NODE=0
    echo "    既存の Node.js $(node --version) を使用します"
  fi
fi
if [[ "$NEED_NODE" -eq 1 ]]; then
  echo "    Node.js 22 をインストールします (NodeSource)"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs
fi

echo "==> SteamCMD をインストール中… ($STEAMCMD_DIR)"
mkdir -p "$STEAMCMD_DIR"
if [[ ! -x "$STEAMCMD_DIR/steamcmd.sh" ]]; then
  curl -fsSL https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz \
    | tar -xz -C "$STEAMCMD_DIR"
fi

echo "==> config.json を生成中…"
mkdir -p "$SERVER_DIR"
if [[ ! -f "$APP_DIR/config.json" ]]; then
  cat > "$APP_DIR/config.json" <<EOF
{
  "serverDir": "$SERVER_DIR",
  "steamcmdPath": "$STEAMCMD_DIR/steamcmd.sh",
  "gamePort": 7777,
  "maxPlayers": 8,
  "applyMaxPlayersOnStart": true,
  "autoRestart": true,
  "managerPort": 8080,
  "managerHost": "127.0.0.1"
}
EOF
  echo "    生成しました: $APP_DIR/config.json"
else
  echo "    既存の config.json を保持します"
fi

echo "==> systemd サービスを設定中… ($SERVICE_NAME)"
cat > "/etc/systemd/system/$SERVICE_NAME.service" <<EOF
[Unit]
Description=Satisfactory Server Manager
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR
ExecStart=$(command -v node) $APP_DIR/src/index.js
Restart=on-failure
RestartSec=5
# ゲームサーバー停止(SIGTERM 後最大 30 秒)を待ってから殺す
TimeoutStopSec=60

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now "$SERVICE_NAME"

# メモリ 8GB 以下ならスワップ追加を提案(未設定の場合)
TOTAL_MEM_KB=$(grep MemTotal /proc/meminfo | awk '{print $2}')
SWAP_KB=$(grep SwapTotal /proc/meminfo | awk '{print $2}')
if [[ "$TOTAL_MEM_KB" -lt $((12 * 1024 * 1024)) && "$SWAP_KB" -eq 0 ]]; then
  echo ""
  echo "【推奨】メモリが 12GB 未満でスワップ未設定です。以下で 8GB のスワップを追加できます:"
  echo "  fallocate -l 8G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile"
  echo "  echo '/swapfile none swap sw 0 0' >> /etc/fstab"
fi

cat <<EOF

========================================================================
セットアップ完了!

次の手順:
 1. XServer VPS パネルの「パケットフィルター設定」で以下を許可:
      TCP 7777, 8888 / UDP 7777, 15000, 15777(+SSH 用の TCP 22)
 2. 手元の PC で SSH トンネルを張る:
      ssh -L 8080:127.0.0.1:8080 root@<VPSのIPアドレス>
 3. ブラウザで http://127.0.0.1:8080/ を開き、
    「インストール / アップデート実行」→ 完了後「起動」
 4. ゲーム内「サーバーへ参加」で <VPSのIPアドレス>:7777 に接続

管理アプリの操作:
  状態確認: systemctl status $SERVICE_NAME
  ログ確認: journalctl -u $SERVICE_NAME -f
========================================================================
EOF
