// Unreal Engine 形式の INI ファイルを、既存の内容を壊さずに編集するユーティリティ。
// Satisfactory の Game.ini / Engine.ini は他ツールやゲーム本体も書き換えるため、
// 対象のセクション・キーだけをピンポイントで更新する。

import fs from "node:fs";
import path from "node:path";

/**
 * INI テキスト内の指定セクションの指定キーを value に設定する。
 * - セクションが無ければ末尾に追加する
 * - キーが無ければセクション末尾に追加する
 * - 既存の他の行・コメント・空行はそのまま保持する
 */
export function setIniValue(content, section, key, value) {
  const lines = content.length === 0 ? [] : content.split(/\r?\n/);
  const sectionHeader = `[${section}]`;
  const keyRe = new RegExp(
    `^\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=`
  );

  let sectionStart = -1;
  let sectionEnd = lines.length; // 次のセクション開始行(排他的)
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (sectionStart === -1) {
      if (trimmed === sectionHeader) sectionStart = i;
    } else if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      sectionEnd = i;
      break;
    }
  }

  if (sectionStart === -1) {
    // セクションごと追加
    const out = [...lines];
    if (out.length > 0 && out[out.length - 1].trim() !== "") out.push("");
    out.push(sectionHeader, `${key}=${value}`, "");
    return out.join("\n");
  }

  for (let i = sectionStart + 1; i < sectionEnd; i++) {
    if (keyRe.test(lines[i])) {
      lines[i] = `${key}=${value}`;
      return lines.join("\n");
    }
  }

  // セクションはあるがキーが無い → セクション内の最後の非空行の直後に挿入
  let insertAt = sectionStart + 1;
  for (let i = sectionStart + 1; i < sectionEnd; i++) {
    if (lines[i].trim() !== "") insertAt = i + 1;
  }
  lines.splice(insertAt, 0, `${key}=${value}`);
  return lines.join("\n");
}

/** INI テキストから値を読み取る。見つからなければ null。 */
export function getIniValue(content, section, key) {
  const lines = content.split(/\r?\n/);
  const sectionHeader = `[${section}]`;
  const keyRe = new RegExp(
    `^\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=\\s*(.*)$`
  );
  let inSection = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      inSection = trimmed === sectionHeader;
      continue;
    }
    if (inSection) {
      const m = line.match(keyRe);
      if (m) return m[1].trim();
    }
  }
  return null;
}

/**
 * サーバーインストール先から設定ディレクトリを推定する。
 * Windows 版: FactoryGame/Saved/Config/WindowsServer
 * Linux 版:   FactoryGame/Saved/Config/LinuxServer
 */
export function resolveConfigDir(serverDir, platform = process.platform) {
  const sub = platform === "win32" ? "WindowsServer" : "LinuxServer";
  return path.join(serverDir, "FactoryGame", "Saved", "Config", sub);
}

/**
 * MaxPlayers を Game.ini に書き込む。
 * Satisfactory の最大接続人数は
 *   [/Script/Engine.GameSession] MaxPlayers=<n>
 * で決まる(デフォルト 4)。アップデートで初期化されることがあるため、
 * このアプリはサーバー起動のたびに再適用する。
 */
export function applyMaxPlayers(serverDir, maxPlayers, platform = process.platform) {
  if (!Number.isInteger(maxPlayers) || maxPlayers < 1 || maxPlayers > 128) {
    throw new Error(`MaxPlayers が不正です: ${maxPlayers}(1〜128 の整数)`);
  }
  const configDir = resolveConfigDir(serverDir, platform);
  fs.mkdirSync(configDir, { recursive: true });
  const gameIni = path.join(configDir, "Game.ini");
  const current = fs.existsSync(gameIni) ? fs.readFileSync(gameIni, "utf8") : "";
  const updated = setIniValue(
    current,
    "/Script/Engine.GameSession",
    "MaxPlayers",
    String(maxPlayers)
  );
  fs.writeFileSync(gameIni, updated, "utf8");
  return gameIni;
}

/** 現在 Game.ini に設定されている MaxPlayers を読む(未設定なら null)。 */
export function readMaxPlayers(serverDir, platform = process.platform) {
  const gameIni = path.join(resolveConfigDir(serverDir, platform), "Game.ini");
  if (!fs.existsSync(gameIni)) return null;
  const value = getIniValue(
    fs.readFileSync(gameIni, "utf8"),
    "/Script/Engine.GameSession",
    "MaxPlayers"
  );
  if (value === null) return null;
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? null : n;
}
