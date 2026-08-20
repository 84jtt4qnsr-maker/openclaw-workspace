import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  setIniValue,
  getIniValue,
  applyMaxPlayers,
  readMaxPlayers,
  resolveConfigDir
} from "../src/iniConfig.js";

const SECTION = "/Script/Engine.GameSession";

test("空の内容にセクションとキーを追加できる", () => {
  const out = setIniValue("", SECTION, "MaxPlayers", "8");
  assert.equal(getIniValue(out, SECTION, "MaxPlayers"), "8");
  assert.match(out, /\[\/Script\/Engine\.GameSession\]/);
});

test("既存キーを上書きし、他の行は保持する", () => {
  const input = [
    "[/Script/FactoryGame.FGSaveSession]",
    "mNumRotatingAutosaves=5",
    "",
    `[${SECTION}]`,
    "; comment line",
    "MaxPlayers=4",
    "",
    "[/Script/Engine.Other]",
    "Foo=Bar"
  ].join("\n");
  const out = setIniValue(input, SECTION, "MaxPlayers", "16");
  assert.equal(getIniValue(out, SECTION, "MaxPlayers"), "16");
  assert.match(out, /mNumRotatingAutosaves=5/);
  assert.match(out, /; comment line/);
  assert.match(out, /Foo=Bar/);
  assert.doesNotMatch(out, /MaxPlayers=4/);
});

test("セクションはあるがキーが無い場合はセクション内に追加する", () => {
  const input = [`[${SECTION}]`, "SomeOther=1", "", "[Next]", "A=1"].join("\n");
  const out = setIniValue(input, SECTION, "MaxPlayers", "12");
  assert.equal(getIniValue(out, SECTION, "MaxPlayers"), "12");
  // [Next] セクションには追加されていないこと
  const nextIdx = out.indexOf("[Next]");
  assert.ok(out.indexOf("MaxPlayers=12") < nextIdx);
});

test("CRLF 改行の内容でも編集できる", () => {
  const input = `[${SECTION}]\r\nMaxPlayers=4\r\n`;
  const out = setIniValue(input, SECTION, "MaxPlayers", "10");
  assert.equal(getIniValue(out, SECTION, "MaxPlayers"), "10");
});

test("applyMaxPlayers が Game.ini を作成し readMaxPlayers で読み戻せる", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sfm-test-"));
  try {
    const ini = applyMaxPlayers(dir, 8, "linux");
    assert.equal(ini, path.join(resolveConfigDir(dir, "linux"), "Game.ini"));
    assert.equal(readMaxPlayers(dir, "linux"), 8);
    applyMaxPlayers(dir, 16, "linux");
    assert.equal(readMaxPlayers(dir, "linux"), 16);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("不正な MaxPlayers は拒否される", () => {
  assert.throws(() => applyMaxPlayers("/tmp/x", 0, "linux"));
  assert.throws(() => applyMaxPlayers("/tmp/x", 4.5, "linux"));
  assert.throws(() => applyMaxPlayers("/tmp/x", 999, "linux"));
});

test("resolveConfigDir がプラットフォームごとのパスを返す", () => {
  assert.match(resolveConfigDir("/srv/sf", "linux"), /LinuxServer$/);
  assert.match(resolveConfigDir("C:\\SF", "win32"), /WindowsServer$/);
});
