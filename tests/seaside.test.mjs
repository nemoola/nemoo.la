import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const art = new URL("../public/seaside/", import.meta.url);
function dimensions(path) {
  const bytes = readFileSync(new URL(path, art));
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", path);
  assert.equal(bytes.toString("ascii", 8, 16), "WEBPVP8L", path);
  const bits = bytes.readUInt32LE(21);
  // In a VP8L header the bit following the two 14-bit dimensions flags alpha.
  const hasAlpha = Boolean(bits & (1 << 28));
  assert.equal(hasAlpha, !path.endsWith("sea.webp"), path + " transparency");
  return [(bits & 16383) + 1, ((bits >>> 14) & 16383) + 1];
}

test("each theme has the matching lossless exports for the layout anchors", () => {
  for (const theme of ["day", "night"]) {
    const size = (name) => dimensions(theme + "/" + name + ".webp");
    for (const file of readdirSync(new URL(theme + "/", art))) dimensions(theme + "/" + file);
    assert.deepEqual(size("sea"), [1440, 900]);
    assert.deepEqual(size("phone-sea"), [390, 844]);
    assert.deepEqual(size("window"), [1440, 960]);
    assert.deepEqual(size("phone-window"), [363, 785]);
    assert.deepEqual(size("desk"), [1440, 960]);
    assert.deepEqual(size("clouds"), [1440, 900]);
    assert.deepEqual(size("phone-clouds"), [390, 844]);
  }
  assert.deepEqual(dimensions("day/clouds-list.webp"), [1440, 900]);
  assert.deepEqual(dimensions("day/phone-clouds-list.webp"), [390, 844]);
  assert.deepEqual(dimensions("day/birds.webp"), [95, 42]);
  assert.deepEqual(dimensions("night/moon.webp"), [162, 162]);
});
