import { curve, period, type Layout } from "./motion";

const turn = 2 * Math.PI;
const cycle = period / 1000;
const bright = "#ffffff";
type Dot = (x: number, y: number, w: number, h: number, color: string, alpha: number) => void;

// Short runs of solid pixels keep the glints, wings and stars on the same grid as the PNGs.
export function animateView(dot: Dot, size: Layout, night: boolean, t: number, horizon: number, p: number) {
  const { w, mobile } = size;
  const phase = (turn * t) / cycle;
  function sparkle(x: number, y: number, r: number, alpha: number) {
    dot(x - r, y, 2 * r + 1, 1, bright, alpha);
    dot(x, y - r, 1, 2 * r + 1, bright, alpha);
    if (r > 3) dot(x - 1, y - 1, 3, 3, bright, alpha);
  }
  for (let i = 0; i < 94; i++) {
    const x = (i * 431) % w;
    const y = horizon + 8 + ((i * 113) % 236);
    const pulse = Math.max(0, Math.cos(phase * (11 + (i % 3)) + i * 1.83)) ** 4;
    if (pulse < 0.03) continue;
    dot(x, y, 4 + (i % 13), 2, night ? "#88ebff" : bright, pulse * 0.84);
    if (i % 4 === 0) sparkle(x + 4, y, Math.round(5 * pulse), pulse);
  }
  const gain = 1 - curve(p, 0.2, 0.68);
  if (!gain) return;
  if (night) {
    for (let i = 0; i < 29; i++) {
      const x = (i * 311 + 43) % w;
      if (x < w * 0.52 && x > w * 0.12) continue;
      sparkle(
        x,
        (horizon * ((i * 27) % 82)) / 100,
        2 + (i % 4),
        gain * (0.47 + 0.4 * Math.sin(phase * (6 + (i % 4)) + i)),
      );
    }
    const fall = curve(t, 1.51, 2.2);
    if (fall > 0 && fall < 1) {
      const x = w * (0.78 - fall * 0.26),
        y = horizon * (0.04 + fall * 0.25);
      for (let j = 0; j < 55; j++)
        dot(x + j * 2, y - j, 3, 2, bright, gain * Math.sin(Math.PI * fall) * (1 - j / 55));
      sparkle(x, y, 5, gain * Math.sin(Math.PI * fall));
    }
  } else {
    const flight = (t - 0.1) / 4.86;
    if (flight < 0 || flight > 1) return;
    const fade = gain * curve(flight, 0, 0.23) * (1 - curve(flight, 0.7, 1));
    for (const [i, span] of [11, 17, 12].entries()) {
      const x = w * ((mobile ? -0.04 : 0.52) + flight * 0.27) + i * 49;
      const y = horizon * (mobile ? 0.91 - flight * 0.135 : 0.29 - flight * 0.25) + [19, 0, 13][i];
      const flap = Math.cos(turn * 8 * flight + i * 0.65);
      for (let a = -span; a <= span; a++) {
        const dy = Math.round(Math.abs(a) * flap * 0.54 + Math.sin((Math.abs(a) / span) * Math.PI) * 3.7);
        dot(x + a, y - dy, 2, 3, "#5188b5", fade * 0.75);
        dot(x + a, y - dy - 2, 2, 3, bright, fade);
      }
    }
  }
}

export function bubbles(dot: Dot, t: number) {
  for (let i = 0; i < 10; i++) {
    const age = ((t * 5) / cycle + i * 0.31) % 1;
    const x = 39 + ((i * 41) % 90) + Math.sin(age * turn) * 4,
      y = 375 - age * 183;
    const r = 2 + (i % 3),
      alpha = Math.sin(age * Math.PI) * 0.87;
    dot(x, y, r, 2, bright, alpha);
    dot(x - 1, y + 1, 2, r, bright, alpha);
  }
}
