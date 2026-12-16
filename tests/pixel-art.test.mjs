import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const art = new URL("../public/pixel/", import.meta.url);

function readSprite(path) {
  const png = readFileSync(new URL(path, art));
  assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a", path);
  assert.equal(png[25], 3, path + " must use an indexed palette");
  for (let offset = 8; offset < png.length;) {
    const length = png.readUInt32BE(offset);
    const type = png.toString("ascii", offset + 4, offset + 8);
    if (type === "tRNS") {
      const alpha = png.subarray(offset + 8, offset + 8 + length);
      assert.ok(
        alpha.every((a) => a === 0 || a === 255),
        path + " has translucent pixels",
      );
    }
    offset += length + 12;
  }
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test("day and night sprites have matching dimensions and hard pixel edges", () => {
  const files = (theme) => readdirSync(new URL(theme, art)).sort();
  const day = files("day/");
  assert.deepEqual(files("night/"), [...day, "moon.png"].sort());
  for (const file of day) assert.deepEqual(readSprite("day/" + file), readSprite("night/" + file), file);
  readSprite("night/moon.png");
  assert.deepEqual(readSprite("day/bay.png"), [1920, 960]);
});
