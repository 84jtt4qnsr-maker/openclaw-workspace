// アプリ自体の設定(config.json)の読み書き。
// サーバー本体の設定(Game.ini など)は iniConfig.js が担当する。

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(PROJECT_ROOT, "config.json");

export const DEFAULT_CONFIG = {
  // Satisfactory Dedicated Server のインストール先
  serverDir:
    process.platform === "win32"
      ? "C:\\SatisfactoryServer"
      : path.join(PROJECT_ROOT, "server"),
  // steamcmd 実行ファイルのパス(PATH が通っていれば "steamcmd" のままで良い)
  steamcmdPath: process.platform === "win32" ? "steamcmd.exe" : "steamcmd",
  // ゲームポート(UDP。1.0 以降は同番号の TCP がサーバー API/HTTPS にも使われる)
  gamePort: 7777,
  // 最大接続人数(バニラのデフォルトは 4。このアプリの主目的なのでデフォルト 8)
  maxPlayers: 8,
  // 起動のたびに Game.ini へ MaxPlayers を再適用する
  // (ゲーム側のアップデートで設定が消されることがあるため推奨: true)
  applyMaxPlayersOnStart: true,
  // サーバープロセスが異常終了したら自動で再起動する
  autoRestart: true,
  // 追加の起動引数(例: ["-multihome=0.0.0.0"])
  extraArgs: [],
  // 管理画面(このアプリ)の待ち受けポート
  managerPort: 8080,
  // 管理画面の待ち受けアドレス。LAN 内の他 PC から開くなら "0.0.0.0"
  managerHost: "127.0.0.1"
};

export function loadConfig() {
  let stored = {};
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      stored = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    } catch (err) {
      throw new Error(`config.json の読み込みに失敗しました: ${err.message}`);
    }
  }
  return { ...DEFAULT_CONFIG, ...stored };
}

export function saveConfig(config) {
  const known = {};
  for (const key of Object.keys(DEFAULT_CONFIG)) {
    if (config[key] !== undefined) known[key] = config[key];
  }
  validateConfig(known);
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(known, null, 2) + "\n", "utf8");
  return known;
}

export function validateConfig(config) {
  if (config.maxPlayers !== undefined) {
    const n = config.maxPlayers;
    if (!Number.isInteger(n) || n < 1 || n > 128) {
      throw new Error("maxPlayers は 1〜128 の整数で指定してください");
    }
  }
  for (const key of ["gamePort", "managerPort"]) {
    if (config[key] !== undefined) {
      const n = config[key];
      if (!Number.isInteger(n) || n < 1 || n > 65535) {
        throw new Error(`${key} は 1〜65535 の整数で指定してください`);
      }
    }
  }
  if (config.extraArgs !== undefined) {
    if (
      !Array.isArray(config.extraArgs) ||
      config.extraArgs.some((a) => typeof a !== "string")
    ) {
      throw new Error("extraArgs は文字列の配列で指定してください");
    }
  }
  return config;
}
