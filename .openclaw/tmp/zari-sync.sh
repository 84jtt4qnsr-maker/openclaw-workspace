#!/bin/bash
# zari-sync.sh - ザリの外部脳自動同期スクリプト
# 使用方法: ./zari-sync.sh [options]
#
# Options:
#   --sandbox    sandbox/ の変更を同期
#   --skills     skills/ の差分をコミット
#   --growth     成長ログをコミット
#   --all        すべてを同期（デフォルト）
#   --status     同期状況を表示
#   --dry-run    実行内容を表示だけ

set -euo pipefail

# 設定
ZARI_ROOT="/Volumes/SSD storage/zari"
GITHUB_DIR="$ZARI_ROOT/github/repos"
WORKSPACE="/Users/sver/.openclaw/workspace"
LOG_FILE="$ZARI_ROOT/tmp/sync.log"
BRANCH="main"

# カラー
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
NC='\033[0m'

# ログ関数
log() {
    local msg="[$(date '+%Y-%m-%d %H:%M:%S')] $1"
    echo -e "$msg"
    echo "$msg" >> "$LOG_FILE" 2>/dev/null || true
}

# エラーログ
error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}" >&2
    echo "ERROR: $1" >> "$LOG_FILE" 2>/dev/null || true
}

# 確認
confirm() {
    echo -e "${YELLOW}Proceed? [y/N]: ${NC}"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        echo "Cancelled."
        exit 0
    fi
}

# 同期状況表示
show_status() {
    echo "=== Zari Sync Status ==="
    echo ""
    
    for repo in zari-skills zari-notes zari-memos; do
        local path="$GITHUB_DIR/$repo"
        if [ -d "$path" ]; then
            local status
            status=$(cd "$path" && git status --short 2>/dev/null || echo "error")
            local commits
            commits=$(cd "$path" && git log --oneline -1 2>/dev/null || echo "empty")
            echo -e "  ${GREEN}$repo${NC}"
            echo "    latest: $commits"
            if [ "$status" != "" ] && [ "$status" != "error" ]; then
                echo -e "    ${YELLOW}changes: ${#status[@]} files${NC}"
            else
                echo "    status: up to date"
            fi
            echo ""
        else
            echo -e "  ${RED}$repo${NC} - not cloned"
            echo ""
        fi
    done
    
    # ストレージ使用量
    echo "=== Storage ==="
    df -h "$ZARI_ROOT" | tail -1 | awk '{printf "  Used: %s / %s (%s)\n", $3, $2, $5}'
    echo ""
}

# sandbox 同期
sync_sandbox() {
    log "Syncing sandbox..."
    local sandbox_src="$WORKSPACE/sandbox"
    local sandbox_dst="$GITHUB_DIR/zari-notes/sandbox"
    
    if [ ! -d "$sandbox_dst" ]; then
        mkdir -p "$sandbox_dst"
    fi
    
    # 差分をコピー
    rsync -a --delete "$sandbox_src/" "$sandbox_dst/" 2>/dev/null || \
        cp -R "$sandbox_src/"* "$sandbox_dst/" 2>/dev/null
    
    cd "$GITHUB_DIR/zari-notes"
    git add sandbox/
    git diff --cached --quiet || git commit -m "sync: sandbox update $(date '+%Y-%m-%d %H:%M')"
    git push origin "$BRANCH"
    log "sandbox synced."
}

# スキル同期
sync_skills() {
    log "Syncing skills..."
    local skills_src="$WORKSPACE/skills"
    local skills_dst="$GITHUB_DIR/zari-skills/skills"
    
    if [ -d "$skills_src" ]; then
        if [ ! -d "$skills_dst" ]; then
            mkdir -p "$skills_dst"
        fi
        rsync -a --delete "$skills_src/" "$skills_dst/" 2>/dev/null || \
            cp -R "$skills_src/"* "$skills_dst/" 2>/dev/null
    fi
    
    cd "$GITHUB_DIR/zari-skills"
    git add skills/
    git diff --cached --quiet || git commit -m "sync: skills update $(date '+%Y-%m-%d %H:%M')"
    git push origin "$BRANCH"
    log "skills synced."
}

# 成長ログ同期
sync_growth() {
    log "Syncing growth log..."
    local growth_src="$WORKSPACE/memory"
    local growth_dst="$GITHUB_DIR/zari-notes/growth"
    
    if [ -d "$growth_src" ]; then
        if [ ! -d "$growth_dst" ]; then
            mkdir -p "$growth_dst"
        fi
        rsync -a --delete "$growth_src/" "$growth_dst/" 2>/dev/null || \
            cp -R "$growth_src/"* "$growth_dst/" 2>/dev/null
    fi
    
    cd "$GITHUB_DIR/zari-notes"
    git add growth/
    git diff --cached --quiet || git commit -m "sync: growth log $(date '+%Y-%m-%d')"
    git push origin "$BRANCH"
    log "growth log synced."
}

# メイン
main() {
    local mode="${1:-all}"
    
    case "$mode" in
        --status|-s)
            show_status
            ;;
        --sandbox)
            sync_sandbox
            ;;
        --skills)
            sync_skills
            ;;
        --growth)
            sync_growth
            ;;
        --all)
            sync_sandbox
            sync_skills
            sync_growth
            log "All synced."
            ;;
        --dry-run)
            echo "Would sync:"
            echo "  sandbox → zari-notes/sandbox"
            echo "  skills → zari-skills/skills"
            echo "  growth → zari-notes/growth"
            ;;
        *)
            echo "Usage: $0 [--all|--sandbox|--skills|--growth|--status|--dry-run]"
            exit 1
            ;;
    esac
}

main "$@"
