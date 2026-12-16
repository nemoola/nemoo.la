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

// Keep artwork on one device-pixel grid. DOM type has its own scale in CSS.
export function layout(width: number, height: number, dpr = 1) {
  const mobile = width / height < 0.8;
  const nativeWidth = mobile ? 780 : 1920;
  const maxHeight = mobile ? 1960 : 1400;
  const dots = Math.max(1, Math.round(dpr * Math.max(width / nativeWidth, height / maxHeight)));
  const pixelsX = Math.round((width * dpr) / dots);
  const pixelsY = Math.round((height * dpr) / dots);
  const unit = Math.max(pixelsX / nativeWidth, pixelsY / maxHeight);
  const w = pixelsX / unit;
  const h = pixelsY / unit;
  const horizon = h * (mobile ? 0.627 : 0.649);
  const listHorizon =
    h * (mobile ? 0.713 : 0.649) +
    h * (mobile ? 0.123 : 0.09) * (1 - curve(height, mobile ? 480 : 320, mobile ? 680 : 520));

  // On wide monitors leave a strip of open water between the copy and the desk.
  const large = mobile ? 0 : curve(width, 1580, 3200);
  const scale = mobile ? Math.min(w / 702, h / 1210) : Math.min(w / 1680, h / 890) * (1 - 0.125 * large);
  // The glass extends to x=863 in desk coordinates. Keep another 32 dots clear.
  const catX = mobile
    ? (w - 710 * scale) / 2
    : Math.min(w - 895 * scale, (0.735 - large * 0.031) * w - 360 * scale);
  const catY = h - 622 * scale;
  return { mobile, w, h, pixelsX, pixelsY, unit, horizon, listHorizon, catX, catY, scale };
}
export type Layout = ReturnType<typeof layout>;
