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

test("both design viewports render at 1:1 and short screens fit without overflow", () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ]) {
    const size = layout(w, h);
    assert.equal(size.zoom, 1);
    assert.equal(size.scale, 1);
    assert.equal(size.visible, h);
  }
  for (const [w, h] of [
    [1280, 720],
    [390, 700],
    [844, 390],
    [320, 568],
    [1024, 1366],
  ]) {
    const size = layout(w, h);
    assert.equal(size.mobile, w / h < 1.05);
    assert.ok(size.w * size.zoom <= w + 0.001);
    assert.ok(size.visible * size.zoom <= h + 0.001);
    assert.ok(size.scale <= 1 && size.scale >= 0.85);
  }
});

test("the background holds at the activity section throughout the history transition", () => {
  for (const p of [1, 1.25, 1.5, 1.75, 2]) {
    assert.equal(curve(p, 0.045, 0.979), 1);
    assert.equal(curve(p, 0.373, 0.987), 1);
  }
});
