#!/usr/bin/env bash
# XServer VPS for Game などの公式 Satisfactory イメージ向け:
# 最大接続人数(MaxPlayers)を変更してサーバーを再起動するスクリプト。
#
# 使い方(VPS に SSH ログイン後、root で実行):
#   bash set-maxplayers-official.sh 8
#
# 環境変数で上書き可能:
#   SERVICE=satisfactory-server.service  systemd のサービス名
#   GAME_INI=/path/to/Game.ini           Game.ini のパス(自動検出をスキップ)

set -euo pipefail

MAX_PLAYERS="${1:-}"
SERVICE="${SERVICE:-satisfactory-server.service}"
SECTION="/Script/Engine.GameSession"

if [[ -z "$MAX_PLAYERS" || ! "$MAX_PLAYERS" =~ ^[0-9]+$ || "$MAX_PLAYERS" -lt 1 || "$MAX_PLAYERS" -gt 128 ]]; then
  echo "使い方: bash $0 <最大人数(1〜128)>   例: bash $0 8" >&2
  exit 1
fi

# Game.ini の場所を自動検出(公式イメージはインストール先が非公開のため探す)
if [[ -z "${GAME_INI:-}" ]]; then
  echo "==> Game.ini を検索中…"
  GAME_INI=$(find / -path /proc -prune -o \
    -type f -path '*FactoryGame/Saved/Config/LinuxServer/Game.ini' -print 2>/dev/null | head -1)
  if [[ -z "$GAME_INI" ]]; then
    # まだ Game.ini が生成されていない場合は Config ディレクトリから作る
    CONFIG_DIR=$(find / -path /proc -prune -o \
      -type d -path '*FactoryGame/Saved/Config/LinuxServer' -print 2>/dev/null | head -1)
    if [[ -z "$CONFIG_DIR" ]]; then
      echo "エラー: Satisfactory サーバーの設定ディレクトリが見つかりません。" >&2
      echo "サーバーを一度起動してから再実行するか、GAME_INI=<パス> を指定してください。" >&2
      exit 1
    fi
    GAME_INI="$CONFIG_DIR/Game.ini"
    touch "$GAME_INI"
  fi
fi
echo "==> 対象: $GAME_INI"

echo "==> サーバーを停止中…"
systemctl stop "$SERVICE"

# セクション・キーだけを書き換え、他の行は保持する(冪等)
TMP=$(mktemp)
awk -v sec="[$SECTION]" -v mp="$MAX_PLAYERS" '
  { sub(/\r$/, "") }
  /^\[/ {
    if (insec && !done) { print "MaxPlayers=" mp; done = 1 }
    insec = ($0 == sec)
    print
    next
  }
  insec && $0 ~ /^[ \t]*MaxPlayers[ \t]*=/ {
    if (!done) { print "MaxPlayers=" mp; done = 1 }
    next
  }
  { print }
  END {
    if (!done) {
      if (!insec) print sec
      print "MaxPlayers=" mp
    }
  }
' "$GAME_INI" > "$TMP"
# 所有者・権限を維持したまま内容だけ置き換える
cat "$TMP" > "$GAME_INI"
rm -f "$TMP"

echo "==> 設定内容:"
grep -A1 -F "[$SECTION]" "$GAME_INI" | sed 's/^/    /'

echo "==> サーバーを起動中…"
systemctl start "$SERVICE"
systemctl --no-pager --lines=0 status "$SERVICE" || true

echo ""
echo "完了! 最大接続人数を $MAX_PLAYERS 人に設定しました。"
echo "(ゲーム側から接続し直して反映を確認してください)"
