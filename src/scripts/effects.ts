import { clamp, curve, period } from "./motion";

// Coordinates follow the two original illustrations. The motion itself is shared.
const wavesList = ["wave-1", "wave-2", "wave-3"] as const;
const starList = ["stars-1", "stars-2", "stars-3", "stars-4"] as const;
export const effects = [
  ...wavesList,
  "gulls-up",
  "gulls-down",
  ...starList,
  "meteor",
  "bubbles-1",
  "bubbles-2",
] as const;
type Effect = (typeof effects)[number] | "breath";
export type Paint = (name: Effect, opacity: number, x: number, y: number, w: number, h: number) => void;

const turn = Math.PI * 2;
const mobileRatio = 11 / 24;
const cycle = period / 1000;

export function waves(paint: Paint, t: number, mobile: boolean) {
  // Whole cycles per loop keep the glints continuous when the clock wraps.
  const bounds: readonly [number, number, number, number] = mobile
    ? ([-650, 600, 1156, 123] as const)
    : ([-75, 587, 1484, 157] as const);
  for (const [i, name] of wavesList.entries()) {
    const phase = (turn * (11 + i) * t) / cycle - 2.882 + i * 1.83;
    const opacity = (0.328 + 0.296 * Math.sin(phase)) * (mobile ? 0.564 : 1);
    paint(name, opacity, ...bounds);
  }
}

export function stars(paint: Paint, t: number, mobile: boolean) {
  const bounds: readonly [number, number, number, number] = mobile
    ? ([113, -8, 310, 256] as const)
    : ([594, 1, 549, 454] as const);
  for (const [i, name] of starList.entries()) {
    const phase = (turn * (6 + i) * t) / cycle - 2.612 + i * 2.1;
    paint(name, 0.515 + 0.365 * Math.sin(phase), ...bounds);
  }
  if (t < 1.51 || t > 2.2) return;
  const fade = curve(t, 1.51, 1.65) - 0.12 * curve(t, 1.65, 1.91) - 0.88 * curve(t, 1.91, 2.2);
  const flight = curve(t, 1.51, 2.2);
  const scale = mobile ? mobileRatio : 1;
  const x = (mobile ? 206 : 675) + (144.375 - 285 * flight) * scale;
  const y = (mobile ? 71 : 2) + (157.5 * flight - 78.75) * scale;
  paint("meteor", fade, x, y, 231 * scale, 143 * scale);
}

export function gulls(paint: Paint, t: number, mobile: boolean) {
  if (t < 0.1 || t > 4.96) return;
  const flight = (t - 0.1) / 4.86;
  const distance = mobile ? mobileRatio : 1;
  const spread = 0.65 + 0.35 * Math.sin(Math.PI * flight);
  const width = mobile ? 51.43 : 84.375;
  const height = mobile ? 22.86 : 37.5;
  const x = (mobile ? -6 : 848) + (393.75 * flight - 108.75) * distance;
  const rise = 195 * flight + 9.375 * Math.sin(turn * flight);
  const flap = Math.cos(turn * 8 * flight);
  const y = (mobile ? 448 : 101) + (63.75 - rise + 1.125 * (1 - flap)) * distance;
  const alpha = 0.92 * curve(flight, 0, 0.28) * (1 - curve(flight, 0.72, 1));
  const left = x + (width * (1 - spread)) / 2;
  const top = y + (height * (1 - spread)) / 2;
  const mix = (1 + flap) / 2;
  paint("gulls-up", alpha * mix, left, top, width * spread, height * spread);
  paint("gulls-down", alpha * (1 - mix), left, top, width * spread, height * spread);
}

export function deskEffects(paint: Paint, t: number, mobile: boolean) {
  const breath = (t / cycle) * 4;
  const phase = breath % 1;
  const lift = curve(phase, 0.075, 0.445) - curve(phase, 0.445, 0.93);
  const offset = lift * (mobile ? 2.92 : 6.375) * (Math.floor(breath) % 2 ? 0.87 : 1);
  if (mobile) {
    paint("breath", lift, 35, 546.83 - offset, 155.44, 155.44);
    return;
  }
  paint("breath", lift, 761.25, 441.5 - offset, 255, 255);
  for (const i of [0, 1] as const) {
    const age = (t % (cycle / 5)) - (i ? 0.4 : 0.09);
    const fade = 0.73 * curve(age, 0, 0.49) - 0.11 * curve(age, 0.49, 1.55) - 0.62 * curve(age, 1.55, 2.1);
    paint(
      i ? "bubbles-2" : "bubbles-1",
      clamp(fade),
      1355.625,
      533.375 - 28.125 * curve(age, 0, 2.1),
      84.375,
      187.5,
    );
  }
}
