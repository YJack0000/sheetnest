// Run with: node --test tests/node/
//
// WebAssembly linear memory only ever grows, so a leak in the engine shows up
// as `memory.buffer.byteLength` climbing with every generation and never
// coming back. This loads its own instance of the web build (separate from
// the one nest.test.mjs uses) so the numbers reflect this test alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const webJs = import.meta.resolve("sheetnest/web");
const sn = await import(webJs);
const wasm = sn.initSync({
  module: readFileSync(fileURLToPath(new URL("sheetnest_bg.wasm", webJs))),
});
const mb = () => wasm.memory.buffer.byteLength / 2 ** 20;

const fixture = (name) =>
  readFileSync(fileURLToPath(new URL(`../../../../fixtures/${name}.dxf`, import.meta.url)));

test("memory stays bounded as generations increase", () => {
  const parts = [];
  for (const [name, qty] of [
    ["bracket_l", 6],
    ["gusset", 5],
    ["disc", 4],
    ["plate_rounded", 3],
    ["strip", 4],
  ]) {
    parts.push(...sn.Part.fromDxf(fixture(name), `${name}.dxf`, qty).parts);
  }
  const run = (maxGenerations) => {
    const s = sn.nest(parts, {
      sheetWidth: 1000,
      sheetHeight: 600,
      spacing: 3,
      margin: 5,
      seed: 7,
      maxGenerations,
      timeLimitMs: 600000,
    });
    assert.equal(s.toJSON().stats.placed, 22);
    s.free();
    return mb();
  };

  const afterShort = run(2);
  const afterLong = run(30);
  // Before the fix every generation leaked ~60 MB here (30 generations
  // reached gigabytes). A bounded engine reuses what the short run already
  // grew, so the long run adds next to nothing.
  assert.ok(
    afterLong - afterShort < 8,
    `30 generations grew memory from ${afterShort.toFixed(1)} MB to ${afterLong.toFixed(1)} MB`,
  );
  assert.ok(afterLong < 48, `memory reached ${afterLong.toFixed(1)} MB`);
});
