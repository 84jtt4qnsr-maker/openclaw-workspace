// SteamCMD を使った Satisfactory Dedicated Server の
// インストール / アップデート(Steam AppID: 1690800、匿名ログイン可)。

import { spawn } from "node:child_process";

export const SATISFACTORY_SERVER_APPID = "1690800";

/**
 * steamcmd を起動してサーバーをインストール / アップデートする。
 * 進捗行は onLog コールバックへ流す。完了で resolve、失敗で reject。
 */
export function installOrUpdate({ steamcmdPath, serverDir, onLog }) {
  const args = [
    "+force_install_dir",
    serverDir,
    "+login",
    "anonymous",
    "+app_update",
    SATISFACTORY_SERVER_APPID,
    "validate",
    "+quit"
  ];
  onLog?.(`steamcmd 実行: ${steamcmdPath} ${args.join(" ")}`);

  return new Promise((resolve, reject) => {
    const child = spawn(steamcmdPath, args, { stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (d) => onLog?.(d.toString()));
    child.stderr.on("data", (d) => onLog?.(d.toString()));
    child.on("error", (err) => {
      reject(
        new Error(
          `steamcmd を起動できませんでした (${steamcmdPath}): ${err.message}\n` +
            "SteamCMD をインストールし、config の steamcmdPath にパスを設定してください"
        )
      );
    });
    child.on("exit", (code) => {
      if (code === 0) {
        onLog?.("インストール / アップデート完了");
        resolve();
      } else {
        reject(new Error(`steamcmd が異常終了しました (exit code ${code})`));
      }
    });
  });
}
