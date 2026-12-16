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

test("the reference viewports preserve both illustrations at their original coordinates", () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ]) {
    const size = layout(w, h);
    assert.equal(size.visibleWidth, w);
    assert.equal(size.visibleHeight, h);
    assert.equal(size.horizon, 0);
    assert.equal(size.desk, 0);
    assert.equal(size.deskScale, 1);
  }
});

test("the artwork fills the viewport without letterboxing or stretching the cat", () => {
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [393, 874],
    [430, 932],
    [768, 1024],
    [650, 780],
    [844, 390],
    [1024, 768],
    [1363, 936],
    [1440, 900],
    [3440, 1440],
    [3840, 2160],
    [5120, 1440],
  ]) {
    const { w, h, visibleWidth, visibleHeight, horizon, listHorizon, desk, deskScale, deskLeft } = layout(
      width,
      height,
    );
    assert.ok(visibleWidth <= w && visibleHeight <= h);
    assert.ok(Math.abs(visibleWidth / visibleHeight - width / height) < 1e-6);
    assert.ok(horizon <= 0 && horizon + h >= visibleHeight - 1e-6);
    assert.ok(listHorizon >= horizon && listHorizon <= 0);
    assert.ok(deskScale <= 1);
    assert.ok(Math.abs(deskLeft + w * deskScale - visibleWidth) < 1e-6);
    assert.ok(desk + h * deskScale >= visibleHeight - 1e-6);
  }
});

test("the window and tabletop leave the sleeping cat in frame on wide screens", () => {
  for (const width of [2560, 3440, 5120]) {
    const { desk, deskScale, visibleHeight } = layout(width, 1440);
    assert.ok(desk + 280 * deskScale > 0, "tail tip");
    assert.ok(desk + 840 * deskScale <= visibleHeight, "front paw");
  }
});

test("4K uses a 3x dot grid, including a 1920px viewport at 2x DPR", () => {
  for (const dpr of [1, 1.5, 2]) {
    const frame = layout(3840 / dpr, 2160 / dpr, dpr);
    assert.equal(frame.pixelsX, 1280);
    assert.equal(frame.pixelsY, 720);
  }
});

test("the background holds at the activity section throughout the history transition", () => {
  for (const p of [1, 1.25, 1.5, 1.75, 2]) {
    assert.equal(curve(p, 0.045, 0.979), 1);
    assert.equal(curve(p, 0.373, 0.987), 1);
  }
});
