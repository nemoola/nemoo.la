import assert from "node:assert/strict";
import test from "node:test";
import { layout, coast } from "../src/scripts/layout.ts";

const frames = [
  // width, height, content edge, heading, desk width, horizon %
  [320, 568, 18, 60, 625, 68],
  [390, 844, 24, 74, 816, 63],
  [600, 900, 40, 89, 1032, 62.5],
  [834, 1194, 64, 110, 1370, 60],
  [844, 390, 54, 64, 528, 70.3],
  [1024, 768, 64, 102, 1030, 63.1],
  [1440, 900, 172, 126, 1260, 62.2],
  [1920, 1080, 264, 142, 1480, 60],
  [2648, 1489, 476, 162, 1992, 60],
  [3840, 2160, 808, 204, 2832, 59.6],
];

test("copy, foreground and horizon match the design anchors independently of device density", () => {
  for (const [w, h, left, name, desk, sea] of frames)
    for (const dpr of [1, 1.45, 2, 3]) {
      const s = layout(w, h, dpr);
      assert.equal(Math.round(s.gutter), left);
      assert.equal(s.frame.name, name);
      assert.equal(Math.round(s.frame.desk), desk);
      assert.ok(Math.abs(s.horizon - (h * sea) / 100) < 0.01);
      assert.ok(s.pixelsX <= 3840 && s.pixelsY <= 2560);
    }
});

test("the sea covers every edge at every scroll position, including during rotation", () => {
  for (const [w, h] of [
    ...frames,
    [375, 667],
    [430, 932],
    [320, 932],
    [680, 720],
    [1363, 936],
    [1536, 864],
    [3440, 1440],
    [5120, 1440],
  ]) {
    for (const size of [layout(w, h), layout(h, w)]) {
      for (let i = 0; i <= 20; i++) {
        const rect = coast(size, i / 20);
        assert.ok(rect.x < 0.001 && rect.y < 0.001);
        assert.ok(rect.x + rect.width >= size.w - 0.001 && rect.y + rect.height >= size.h - 0.001);
        if (size.tablet && i === 20) {
          const cat = rect.x + rect.width * 0.762;
          assert.ok(cat > size.w * 0.56 && cat < size.w * 0.9);
        }
      }
    }
  }
});
test("wide displays keep the text and the sleeping cat bounded by height", () => {
  const s = layout(5120, 1440);
  assert.ok(s.frame.name < 165 && s.frame.desk < 2020);
  assert.equal(layout(2648, 1489, 1.45).pixelsX, 3840);
  assert.equal(layout(3840, 2160).pixelsX, 3840);
});
