// Satisfactory Dedicated Server プロセスの起動・停止・監視。

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { EventEmitter } from "node:events";
import { applyMaxPlayers } from "./iniConfig.js";

const LOG_BUFFER_MAX = 1000; // 保持する最新ログ行数

/** インストール先からサーバー起動スクリプトのパスを返す(無ければ null)。 */
export function findServerExecutable(serverDir) {
  const candidates =
    process.platform === "win32"
      ? [path.join(serverDir, "FactoryServer.exe")]
      : [path.join(serverDir, "FactoryServer.sh")];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

export class ServerProcess extends EventEmitter {
  constructor(getConfig) {
    super();
    this.getConfig = getConfig; // 常に最新の設定を参照するための関数
    this.child = null;
    this.startedAt = null;
    this.logs = [];
    this.stopping = false;
    this.restartTimer = null;
  }

  get running() {
    return this.child !== null;
  }

  status() {
    const config = this.getConfig();
    return {
      running: this.running,
      pid: this.child?.pid ?? null,
      startedAt: this.startedAt,
      installed: findServerExecutable(config.serverDir) !== null,
      serverDir: config.serverDir
    };
  }

  pushLog(source, text) {
    const stamp = new Date().toISOString();
    for (const line of text.split(/\r?\n/)) {
      if (line.trim() === "") continue;
      this.logs.push(`[${stamp}] [${source}] ${line}`);
    }
    if (this.logs.length > LOG_BUFFER_MAX) {
      this.logs.splice(0, this.logs.length - LOG_BUFFER_MAX);
    }
    this.emit("log");
  }

  start() {
    if (this.running) throw new Error("サーバーは既に起動しています");
    const config = this.getConfig();
    const exe = findServerExecutable(config.serverDir);
    if (!exe) {
      throw new Error(
        `サーバー本体が見つかりません: ${config.serverDir}\n先に「インストール / アップデート」を実行してください`
      );
    }

    if (config.applyMaxPlayersOnStart) {
      const ini = applyMaxPlayers(config.serverDir, config.maxPlayers);
      this.pushLog(
        "manager",
        `MaxPlayers=${config.maxPlayers} を適用しました (${ini})`
      );
    }

    // Game.ini への書き込みに加えて起動パラメータでも MaxPlayers を渡す。
    // サーバーが終了時に ini を上書きして設定が消えても、こちらは影響を受けない
    // (https://satisfactory.wiki.gg/wiki/Dedicated_servers/Configuration_files)
    const args = [
      "-log",
      "-unattended",
      `-Port=${config.gamePort}`,
      `-ini:Game:[/Script/Engine.GameSession]:MaxPlayers=${config.maxPlayers}`,
      ...config.extraArgs
    ];
    this.pushLog("manager", `起動: ${exe} ${args.join(" ")}`);

    this.stopping = false;
    this.child = spawn(exe, args, {
      cwd: config.serverDir,
      stdio: ["ignore", "pipe", "pipe"]
    });
    this.startedAt = new Date().toISOString();

    this.child.stdout.on("data", (d) => this.pushLog("server", d.toString()));
    this.child.stderr.on("data", (d) => this.pushLog("server", d.toString()));
    this.child.on("error", (err) => {
      this.pushLog("manager", `起動エラー: ${err.message}`);
      this.child = null;
      this.startedAt = null;
      this.emit("exit");
    });
    this.child.on("exit", (code, signal) => {
      this.pushLog(
        "manager",
        `サーバー終了 (code=${code ?? "-"}, signal=${signal ?? "-"})`
      );
      const wasStopping = this.stopping;
      this.child = null;
      this.startedAt = null;
      this.emit("exit");

      const current = this.getConfig();
      if (!wasStopping && current.autoRestart) {
        this.pushLog("manager", "異常終了を検知。10 秒後に自動再起動します…");
        this.restartTimer = setTimeout(() => {
          this.restartTimer = null;
          if (!this.running) {
            try {
              this.start();
            } catch (err) {
              this.pushLog("manager", `自動再起動に失敗: ${err.message}`);
            }
          }
        }, 10_000);
      }
    });
  }

  /** 停止。SIGTERM → 30 秒待って残っていれば SIGKILL。 */
  async stop() {
    if (!this.running) return;
    this.stopping = true;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    const child = this.child;
    this.pushLog("manager", "停止シグナルを送信しました");
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      const killTimer = setTimeout(() => {
        this.pushLog("manager", "応答が無いため強制終了します");
        child.kill("SIGKILL");
      }, 30_000);
      child.once("exit", () => {
        clearTimeout(killTimer);
        resolve();
      });
    });
  }

  async restart() {
    await this.stop();
    this.start();
  }
}
