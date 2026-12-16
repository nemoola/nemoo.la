import assert from "node:assert/strict";
import test from "node:test";
import { Daylight, curve, layout, period } from "../src/scripts/motion.ts";

test("day and night share a continuous, reversible exposure", () => {
  const light = new Daylight();
  assert.equal(light.now(0), 0);
  light.toggle(0);
  assert.equal(light.now(400), 0.5);
  assert.equal(light.now(800), 1);
  light.toggle(1000);
  assert.equal(light.now(1500), 0.5);
  assert.equal(light.now(2000), 0);
});

test("reversing the theme starts at the current colour and scales the duration", () => {
  const light = new Daylight();
  light.toggle(0);
  const mid = light.now(400);
  light.toggle(400);
  assert.equal(light.now(400), mid);
  assert.equal(light.now(650), 0.25);
  assert.equal(light.now(900), 0);
  light.toggle(1000);
  light.toggle(1100);
  assert.ok(light.now(1200) > 0);
  assert.equal(light.now(1350), 0);
});

test("typing can finish during a switch, but a new cycle waits for the sky", () => {
  const light = new Daylight();
  light.toggle(1200);
  assert.equal(light.typingTime(1500), 1500);
  const start = period - 300;
  light.toggle(start);
  assert.equal(light.typingTime(start + 1220), 0);
});

test("reduced motion can settle either direction in one frame", () => {
  const light = new Daylight();
  for (const target of [1, 0]) {
    light.toggle(0);
    light.finish();
    assert.equal(light.now(0), target);
  }
});

test("the sky and water fill the visible grid throughout the scroll", () => {
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [320, 932],
    [393, 874],
    [430, 932],
    [768, 1024],
    [650, 780],
    [844, 390],
    [1024, 768],
    [1363, 936],
    [1440, 900],
    [2648, 1489],
    [3440, 1440],
    [3840, 2160],
    [5120, 1440],
  ]) {
    for (const dpr of [1, 1.45, 2, 3]) {
      const { w, h, mobile, horizon, listHorizon, pixelsX, pixelsY, unit, catX, catY, scale } = layout(
        width,
        height,
        dpr,
      );
      assert.equal(Math.round(w * unit), pixelsX);
      assert.equal(Math.round(h * unit), pixelsY);
      assert.ok(w <= (mobile ? 780 : 1920) + 1e-6);
      assert.ok(horizon > 0 && horizon <= listHorizon && listHorizon < h);
      assert.ok(h - horizon <= 960 - 220, "water below the shoreline");
      assert.ok(catY >= 0 && catY + 592 * scale <= h, "tail and front paw");
      assert.ok(catX + 20 * scale >= 0 && catX + 660 * scale <= w, "back and ears");
      if (!mobile) assert.ok(catX + (685 + 178 + 30) * scale <= w, "clearance beyond the glass");
    }
  }
});

test("a physical 4K screen uses a 2 × 2 dot grid at different zoom levels", () => {
  for (const dpr of [1, 1.5, 2]) {
    const frame = layout(3840 / dpr, 2160 / dpr, dpr);
    assert.equal(frame.pixelsX, 1920);
    assert.equal(frame.pixelsY, 1080);
    assert.equal(frame.unit, 1);
  }
  assert.equal(layout(3840, 2160).scale, 1, "native sprite resolution");
});

test("the background holds at the activity section throughout the history transition", () => {
  for (const p of [1, 1.25, 1.5, 1.75, 2]) {
    assert.equal(curve(p, 0.045, 0.979), 1);
    assert.equal(curve(p, 0.373, 0.987), 1);
  }
});
