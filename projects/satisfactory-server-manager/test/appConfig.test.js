import { test } from "node:test";
import assert from "node:assert/strict";
import { validateConfig, DEFAULT_CONFIG } from "../src/appConfig.js";

test("デフォルト設定はバリデーションを通る", () => {
  assert.doesNotThrow(() => validateConfig(DEFAULT_CONFIG));
});

test("デフォルトの maxPlayers は 4 人を超えている", () => {
  assert.ok(DEFAULT_CONFIG.maxPlayers > 4);
});

test("不正な maxPlayers を拒否する", () => {
  assert.throws(() => validateConfig({ maxPlayers: 0 }));
  assert.throws(() => validateConfig({ maxPlayers: "8" }));
  assert.throws(() => validateConfig({ maxPlayers: 200 }));
});

test("不正なポートを拒否する", () => {
  assert.throws(() => validateConfig({ gamePort: 0 }));
  assert.throws(() => validateConfig({ managerPort: 70000 }));
});

test("extraArgs は文字列配列のみ許可", () => {
  assert.doesNotThrow(() => validateConfig({ extraArgs: ["-multihome=0.0.0.0"] }));
  assert.throws(() => validateConfig({ extraArgs: "-log" }));
  assert.throws(() => validateConfig({ extraArgs: [1] }));
});
