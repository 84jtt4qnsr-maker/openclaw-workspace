// Satisfactory Server Manager — エントリポイント。
// 依存パッケージなし(Node.js 標準ライブラリのみ)で動く管理用 Web サーバー。

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, saveConfig, validateConfig } from "./appConfig.js";
import { ServerProcess } from "./serverProcess.js";
import { installOrUpdate } from "./steamcmd.js";
import { readMaxPlayers } from "./iniConfig.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");

let config = loadConfig();
const server = new ServerProcess(() => config);
let installing = false;

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

async function handleApi(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  switch (route) {
    case "GET /api/status": {
      return json(res, 200, {
        ...server.status(),
        installing,
        config,
        currentIniMaxPlayers: safeReadMaxPlayers()
      });
    }
    case "GET /api/logs": {
      const since = Number.parseInt(url.searchParams.get("since") ?? "0", 10);
      const start = Math.max(0, server.logs.length - 500);
      return json(res, 200, {
        total: server.logs.length,
        lines: server.logs.slice(Math.max(start, since))
      });
    }
    case "GET /api/settings": {
      return json(res, 200, config);
    }
    case "PUT /api/settings": {
      const body = await readBody(req);
      validateConfig(body);
      config = { ...config, ...body };
      saveConfig(config);
      server.pushLog("manager", "設定を保存しました");
      return json(res, 200, config);
    }
    case "POST /api/server/start": {
      server.start();
      return json(res, 200, server.status());
    }
    case "POST /api/server/stop": {
      await server.stop();
      return json(res, 200, server.status());
    }
    case "POST /api/server/restart": {
      await server.restart();
      return json(res, 200, server.status());
    }
    case "POST /api/install": {
      if (installing) throw new Error("インストールは既に実行中です");
      if (server.running) {
        throw new Error("サーバー起動中はアップデートできません。先に停止してください");
      }
      installing = true;
      // 長時間かかるためレスポンスは即返し、進捗はログ API で見せる
      installOrUpdate({
        steamcmdPath: config.steamcmdPath,
        serverDir: config.serverDir,
        onLog: (line) => server.pushLog("steamcmd", line)
      })
        .catch((err) => server.pushLog("manager", `エラー: ${err.message}`))
        .finally(() => {
          installing = false;
        });
      return json(res, 202, { started: true });
    }
    default:
      return json(res, 404, { error: "not found" });
  }
}

function safeReadMaxPlayers() {
  try {
    return readMaxPlayers(config.serverDir);
  } catch {
    return null;
  }
}

function serveStatic(res, url) {
  const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const resolved = path.resolve(PUBLIC_DIR, file);
  if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== path.join(PUBLIC_DIR, "index.html")) {
    return json(res, 403, { error: "forbidden" });
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return json(res, 404, { error: "not found" });
  }
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
  res.writeHead(200, {
    "Content-Type": `${types[path.extname(resolved)] ?? "application/octet-stream"}; charset=utf-8`
  });
  fs.createReadStream(resolved).pipe(res);
}

const httpServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? "localhost"}`);
  try {
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
    } else {
      serveStatic(res, url);
    }
  } catch (err) {
    json(res, 400, { error: err.message });
  }
});

httpServer.listen(config.managerPort, config.managerHost, () => {
  console.log(
    `Satisfactory Server Manager: http://${config.managerHost}:${config.managerPort}/`
  );
  console.log(`サーバーインストール先: ${config.serverDir}`);
  console.log(`最大接続人数 (MaxPlayers): ${config.maxPlayers}`);
});

async function shutdown() {
  console.log("終了処理中… (ゲームサーバーを停止します)");
  try {
    await server.stop();
  } finally {
    process.exit(0);
  }
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
