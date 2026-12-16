export const period = 13500;
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const curve = (x: number, a: number, b: number) => smooth(clamp((x - a) / (b - a)));

// Round the first and last eighth of the dissolve, keeping its middle linear.
function exposure(t: number): number {
  const r = 0.125;
  if (t <= r) return (t - (r / Math.PI) * Math.sin((t * Math.PI) / r)) / (2 * (1 - r));
  if (t >= 1 - r) return 1 - exposure(1 - t);
  return (t - r / 2) / (1 - r);
}

export class Daylight {
  target = 0;
  private from = 0;
  private start = 0;
  private duration = 0;
  private typingDelay = 0;

  now(ms: number) {
    const t = this.duration ? clamp((ms - this.start) / this.duration) : 1;
    return this.from + (this.target - this.from) * exposure(t);
  }

  typingTime(ms: number) {
    return (ms - this.typingDelay) % period;
  }

  toggle(ms: number) {
    this.from = this.now(ms);
    this.target = 1 - this.target;
    this.start = ms;
    const full = this.target ? 800 : 1000;
    this.duration = full * Math.max(0.25, Math.abs(this.target - this.from));
    // Let a word already being typed finish. Only postpone the next cycle.
    const untilNext = period - this.typingTime(ms);
    this.typingDelay += Math.max(0, full + 220 - untilNext);
  }

  finish() {
    this.duration = 0;
  }
}

// Crop in artwork coordinates. Text stays in CSS pixels regardless of the crop or DPR.
export function layout(width: number, height: number, dpr = 1) {
  const aspect = width / height;
  const mobile = aspect < 0.8;
  const w = mobile ? 390 : 1440;
  const h = mobile ? 844 : 900;
  const visibleWidth = Math.min(w, h * aspect);
  const visibleHeight = Math.min(h, w / aspect);
  const offset = visibleHeight - h;
  // Leave sky for the copy, but keep the horizon on screen even on ultrawide displays.
  const horizon = Math.min(
    offset * (mobile ? 0.535 : 0.265),
    visibleHeight * (mobile ? 0.75 : 0.7) - (mobile ? 600 : 587),
    mobile ? visibleHeight - 755 : 0,
  );
  // On the shortest phones, let the last history entry clear the bright clouds.
  const listHorizon = mobile
    ? Math.min(0, horizon + visibleHeight * 0.09 * (1 - curve(height, 480, 580)))
    : horizon;
  // Keep the cat in frame on ultrawide screens. Only the empty tabletop extends to the left.
  const deskScale = Math.min(visibleWidth / w, mobile ? 1 : visibleHeight / 715);
  const desk =
    visibleHeight - h * deskScale + Math.min(mobile ? 46 : 56 * deskScale, -offset * (mobile ? 0.24 : 0.265));
  const deskLeft = !mobile && visibleHeight < 715 ? visibleWidth - w * deskScale : 0;
  const compact = height < 500 && !mobile;

  // Choose an integer number of device pixels per dot near the native art density.
  const density = mobile ? 2 : 1;
  const dot = Math.max(1, Math.round((width * dpr) / (visibleWidth * density)));
  const pixelsX = Math.round((width * dpr) / dot);
  const pixelsY = Math.round((height * dpr) / dot);
  return {
    mobile,
    w,
    h,
    visibleWidth,
    visibleHeight,
    horizon,
    listHorizon,
    desk,
    deskScale,
    deskLeft,
    compact,
    pixelsX,
    pixelsY,
    density,
  };
}

export type Layout = ReturnType<typeof layout>;
