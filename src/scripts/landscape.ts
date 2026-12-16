import { clamp, curve, period, type Layout } from "./motion";
import { animateView, bubbles } from "./effects";

async function loadImage(path: string) {
  const image = new Image();
  image.src = "/pixel/" + path + ".png";
  await image.decode();
  return image;
}

async function loadScene(theme: "day" | "night", mobile: boolean) {
  const load = (name: string) => loadImage(theme + "/" + name);
  const [sky, bay, town, curtain, monitor, table, shade, keyboard, tail, back, face, paw, soda, moon] =
    await Promise.all([
      load(mobile ? "tall-sky" : "sky"),
      load("bay"),
      load("town"),
      mobile ? null : load("curtain"),
      mobile ? null : load("monitor"),
      load("table"),
      load("shade"),
      load("keyboard"),
      load("tail"),
      load("back"),
      load("face"),
      load("paw"),
      mobile ? null : load("soda"),
      theme === "night" ? load("moon") : null,
    ]);
  return { sky, bay, town, curtain, monitor, table, shade, keyboard, tail, back, face, paw, soda, moon };
}
export const loadScenes = (mobile: boolean) =>
  Promise.all([loadScene("day", mobile), loadScene("night", mobile)]);
export type Scenes = Awaited<ReturnType<typeof loadScenes>>;

function drawScene(
  ctx: CanvasRenderingContext2D,
  scene: Scenes[number],
  size: Layout,
  time: number,
  progress: number,
  reduced: boolean,
) {
  const { w, h, unit, mobile, scale } = size;
  const px = (v: number) => Math.round(unit * v);
  const p = clamp(progress);
  const reveal = curve(p, 0.035, 0.99);
  const horizon = size.horizon + (size.listHorizon - size.horizon) * reveal;
  const night = !!scene.moon;
  ctx.imageSmoothingEnabled = false;
  function draw(
    image: HTMLImageElement,
    x: number,
    y: number,
    width = image.width,
    height = image.height,
    alpha = 1,
  ) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, px(x), px(y), px(width), px(height));
  }
  function dot(x: number, y: number, width: number, height: number, color: string, alpha: number) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(px(x), px(y), Math.max(1, px(width)), Math.max(1, px(height)));
  }
  // The shoreline is 220px below the top of the transparent headland.
  const skyWidth = scene.sky.width;
  const skyX = (w - skyWidth) * 0.56;
  const lift = reveal * (mobile ? 48 : 65);
  draw(scene.sky, skyX, -lift, skyWidth, horizon + lift + 2 / unit);
  // Keep the bright cloud rims below the contrast of the white list text.
  if (night && reveal > 0) dot(0, 0, w, horizon + 2 / unit, "#051136", 0.58 * reveal);
  const bayX = mobile ? (w - 1920) * 0.818 : (w - 1920) * 0.67;
  draw(scene.bay, bayX, horizon - 220);
  if (scene.moon) {
    const d = mobile ? Math.min(116, h * 0.077) : Math.min(144, h * 0.128);
    const x = mobile ? w * 0.62 : w * 0.64;
    const y = mobile ? h * 0.478 : h * (h < 660 ? 0.28 : 0.16);
    draw(scene.moon, x - d / 2, y - d / 2 - lift, d, d, 1 - curve(p, 0.013, 0.465));
  }
  if (!reduced) animateView(dot, size, night, time, horizon, p);

  // The skyline follows the horizon, but the rooftop cat stays in frame on wide displays.
  const townY = h - 520 - Math.min(132, (h - horizon) * 0.32) * reveal;
  draw(scene.town, (w - 1920) * 0.69, townY);
  const windowShift = curve(p, 0, 0.742);
  if (scene.curtain && scene.monitor && windowShift < 1) {
    const edge = w + windowShift * 515 * scale;
    const width = Math.min(w * 0.18, 392 * scale);
    draw(scene.curtain, edge - width, 0, width * 1.08, h * 0.74);
    draw(scene.monitor, edge - 183 * scale, h - 968 * scale, 325 * scale, 820 * scale);
  }
  if (p === 1) return;
  const drift = (mobile ? 185 : 450) * scale * curve(p, 0.373, 0.987);
  const drop = 648 * scale * curve(p, 0.045, 0.979);
  const x = size.catX + drift,
    y = size.catY + drop;
  const sprite = (image: HTMLImageElement, dx = 0, dy = 0) =>
    draw(image, x + dx * scale, y + dy * scale, image.width * scale, image.height * scale);
  draw(scene.table, 0, h - 269 * scale + drop, w, 320 * scale);
  sprite(scene.shade, 0, 333);
  sprite(scene.tail);
  const breath = (time / (period / 1000)) * 4;
  const liftBack =
    (curve(breath % 1, 0.075, 0.445) - curve(breath % 1, 0.445, 0.93)) * (Math.floor(breath) % 2 ? 5 : 6);
  sprite(scene.back, 0, reduced ? 0 : -liftBack);
  sprite(scene.keyboard);
  sprite(scene.face);
  sprite(scene.paw);
  if (scene.soda) {
    sprite(scene.soda, 685, 35);
    if (!reduced)
      bubbles(
        (u, v, a, b, c, alpha) =>
          dot(x + (685 + u) * scale, y + (35 + v) * scale, a * scale, b * scale, c, alpha),
        time,
      );
  }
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
