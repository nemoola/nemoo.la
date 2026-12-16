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

export function layout(width: number, height: number) {
  const mobile = width / height < 1.05;
  const w = mobile ? 390 : 1440;
  const h = mobile ? 844 : 900;
  const zoom = Math.min(width, height * (mobile ? 0.59 : 1.894)) / w;
  const visible = Math.min(h, height / zoom);
  const scale = 1 - (mobile ? 0.61 : 0.55) * (1 - visible / h);
  return { mobile, w, h, zoom, visible, scale };
}

export type Layout = ReturnType<typeof layout>;

export type Track = [number, number, string][];
export interface Effect {
  name: string;
  z: number;
  src: [number, number, number, number];
  box: [number, number, number, number];
  tracks: Partial<Record<"OPACITY" | "SCALE_XY" | "TRANSLATION_X" | "TRANSLATION_Y", Track>>;
  opacity: number;
}
