import { clamp, curve, period } from "./motion";
import { coast, type Layout } from "./layout";
import { animateView, bubbles } from "./effects";

async function loadScene(theme: "day" | "night", mobile: boolean) {
  const night = theme === "night";
  async function load(name: string) {
    const img = new Image();
    img.src = "/seaside/" + theme + "/" + name + ".webp";
    await img.decode();
    return img;
  }
  const view = (name: string) => load((mobile ? "phone-" : "") + name);
  const [sea, window, desk, sky, clouds, list] = await Promise.all([
    view("sea"),
    view("window"),
    load("desk"),
    load(night ? "moon" : "birds"),
    view("clouds"),
    night ? null : view("clouds-list"),
  ]);
  return { night, sea, window, desk, sky, clouds, list };
}
export const loadScenes = (mobile: boolean) =>
  Promise.all([loadScene("day", mobile), loadScene("night", mobile)]);
export type Scenes = Awaited<ReturnType<typeof loadScenes>>;
type Context = CanvasRenderingContext2D;

function drawSky(
  ctx: Context,
  scene: Scenes[number],
  size: Layout,
  water: number,
  reveal: number,
  phase: number,
) {
  const { mobile, tablet, low, w, h } = size;
  const { night, clouds, list, sky } = scene;
  const scale = mobile ? Math.max(w / 390, h / 844) : tablet ? Math.max(0.855, w / 760) : w / 1440;
  const width = clouds.width * scale;
  const lift = (mobile ? 30 : tablet ? 70 : 54) * scale * reveal;
  const drift = Math.sin(phase) * Math.min(7, w * 0.005);
  const x = (w - width) * (tablet ? 0.52 : 0.5);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, water);
  ctx.clip();
  // The cloud exports include the masks from the window. The list has its own open sky.
  ctx.globalAlpha = night ? 1 - reveal * (mobile ? 0.61 : 0.68) : 1 - reveal;
  const height = Math.max(clouds.height * scale, water + lift);
  ctx.drawImage(clouds, x + drift, -lift, width, height);
  if (list && reveal > 0) {
    ctx.globalAlpha = reveal;
    ctx.drawImage(list, x + drift, -lift, width, height);
  }
  if (night && reveal > 0) {
    ctx.globalAlpha = 0.18 * reveal;
    ctx.fillStyle = "#031434";
    ctx.fillRect(0, 0, w, water);
  }
  if (night) {
    const d = Math.min(h * 0.18, w * (mobile ? 0.214 : tablet ? 0.195 : 0.115));
    const centerX = w * (tablet ? (w < 720 ? 0.8 : 0.784) : 0.64);
    const centerY = h * (mobile ? 0.463 : tablet ? (w < 720 ? 0.39 : 0.31) : 0.173);
    ctx.globalAlpha = 1 - curve(reveal, 0, 0.52);
    ctx.drawImage(sky, centerX - d / 2, centerY - d / 2 - lift, d, d);
  } else {
    const span = mobile ? 51 : tablet ? 86 : low ? 47 : Math.min(w * 0.066, 150);
    ctx.globalAlpha = 1 - reveal;
    ctx.drawImage(
      sky,
      w * (mobile ? 0.12 : tablet ? 0.67 : 0.54) + Math.sin(phase) * span * 0.46,
      h * (mobile ? 0.505 : tablet ? 0.368 : 0.174) + Math.sin(phase * 2) * 3,
      span,
      (span * sky.height) / sky.width,
    );
  }
  ctx.restore();
}

function drawRoom(
  ctx: Context,
  scene: Scenes[number],
  size: Layout,
  p: number,
  time: number,
  reduced: boolean,
) {
  const { w, h, mobile, tablet, low, frame } = size;
  const desk = Math.round(frame.desk);
  const windowShift = curve(p, 0, 0.742);
  if (windowShift < 1) {
    if (mobile) {
      const width = (desk * 390) / 878;
      const height = (desk * 844) / 878;
      ctx.drawImage(scene.window, w - width * (1 - windowShift), h - height, width, height);
    } else {
      const narrow = w < 1200;
      const width = tablet ? h * 1.43 : Math.max(desk, h * (narrow && !low ? 1.39 : 1.52));
      const offset = tablet
        ? 0.091 * width + Math.min(138, w * 0.204)
        : low || (w >= 1200 && w < 1680)
          ? 0
          : width * 0.025;
      ctx.drawImage(
        scene.window,
        w - width + offset + width * 0.4 * windowShift,
        tablet ? 0 : (-width * 0.04 * 2) / 3,
        width,
        (width * 2) / 3,
      );
    }
  }
  const drop = desk * 0.52 * curve(p, 0.045, 0.979);
  const shift = desk * 0.18 * curve(p, 0.373, 0.987);
  const height = Math.round((desk * 2) / 3);
  // Only the left hand strip of empty desk stretches. The keyboard and cat retain
  // their original aspect ratio. Snap the join to the canvas pixel grid.
  const scale = size.pixelsX / w;
  const edge = Math.round((w + shift + (mobile ? desk * 0.068 : 0) - desk * 0.553) * scale) / scale;
  const breath = reduced ? 0 : (1 - Math.cos((time * 8 * Math.PI) / (period / 1000))) * desk * 0.00088;
  const y = h - height + drop - breath;
  const source = scene.desk;
  if (mobile || tablet) {
    ctx.drawImage(source, w - desk + (mobile ? desk * 0.068 : 0) + shift, y, desk, height + breath);
  } else {
    const cut = source.width * 0.447;
    ctx.drawImage(source, 0, 0, cut, source.height, 0, y, edge, height + breath);
    ctx.drawImage(
      source,
      cut,
      0,
      source.width - cut,
      source.height,
      edge,
      y,
      desk * 0.553 + 1 / scale,
      height + breath,
    );
    if (!reduced)
      bubbles((x, y, dx, dy, color, alpha) => {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(
          w + shift + (desk * (x - 134)) / 2700,
          h + drop + (desk * (y - 453)) / 2350,
          (dx * desk) / 2700,
          (dy * desk) / 2700,
        );
      }, time);
    ctx.globalAlpha = 1;
  }
}

function drawScene(
  ctx: Context,
  scene: Scenes[number],
  size: Layout,
  time: number,
  progress: number,
  reduced: boolean,
) {
  const { w, h } = size;
  ctx.setTransform(size.pixelsX / w, 0, 0, size.pixelsY / h, 0, 0);
  ctx.globalAlpha = 1;
  const p = clamp(progress);
  const reveal = curve(p, 0.035, 0.99);
  const sea = coast(size, reveal);
  ctx.drawImage(scene.sea, sea.x, sea.y, sea.width, sea.height);
  drawSky(ctx, scene, size, sea.horizon, reveal, reduced ? 0 : (time * 2000 * Math.PI) / period);
  if (!reduced) {
    animateView(
      (x, y, dx, dy, color, alpha) => {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(Math.round(x), Math.round(y), dx, dy);
      },
      size,
      scene.night,
      time,
      sea.horizon,
      p,
    );
    ctx.globalAlpha = 1;
  }
  if (p < 1) drawRoom(ctx, scene, size, p, time, reduced);
}

export function createLandscape(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const mix = document.createElement("canvas").getContext("2d", { alpha: false });
  if (!ctx || !mix) return;

  return {
    draw(scenes: Scenes, size: Layout, time: number, progress: number, blend: number, reduced: boolean) {
      // Resize and repaint in the same frame so the browser never displays a cleared canvas.
      const { pixelsX: width, pixelsY: height } = size;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = mix.canvas.width = width;
        canvas.height = mix.canvas.height = height;
      }
      canvas.hidden = false;
      drawScene(ctx, scenes[blend === 1 ? 1 : 0], size, time, progress, reduced);
      // Only composite complete environments, so occluded layers never show through.
      if (blend > 0 && blend < 1) {
        drawScene(mix, scenes[1], size, time, progress, reduced);
        ctx.resetTransform();
        ctx.globalAlpha = blend;
        ctx.drawImage(mix.canvas, 0, 0);
        ctx.globalAlpha = 1;
      }
    },
  };
}
