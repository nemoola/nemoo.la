import { clamp, curve, smooth, type Effect, type Track, type Layout } from "./motion";
import desktopDay from "./desktop-day";
import desktopNight from "./desktop-night";
import mobileDay from "./mobile-day";
import mobileNight from "./mobile-night";

function sample(keys: Track | undefined, time: number, fallback: number) {
  if (!keys?.length) return fallback;
  let last = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const next = keys[i];
    if (time < next[0]) {
      const t = clamp((time - last[0]) / (next[0] - last[0]));
      const f = last[2] === "HOLD" ? 0 : last[2] === "EASE_IN_AND_OUT" ? smooth(t) : t;
      return last[1] + (next[1] - last[1]) * f;
    }
    last = next;
  }
  return last[1];
}

async function loadImage(path: string) {
  const image = new Image();
  image.src = "/sea/" + path + ".webp";
  await image.decode();
  return image;
}

async function loadScene(mobile: boolean, night: boolean) {
  const key = (mobile ? "mobile" : "desktop") + (night ? "-night" : "-day");
  const manifest: Effect[] = mobile ? (night ? mobileNight : mobileDay) : night ? desktopNight : desktopDay;
  const [layers, sky, effects] = await Promise.all([
    loadImage(key),
    loadImage(key + (night ? "-moon" : "-cloud")),
    loadImage(key + "-effects"),
  ]);
  return { layers, sky, effects, night, manifest };
}

export const loadScenes = (mobile: boolean) =>
  Promise.all([loadScene(mobile, false), loadScene(mobile, true)]);
export type Scenes = Awaited<ReturnType<typeof loadScenes>>;

function drawScene(
  ctx: CanvasRenderingContext2D,
  scene: Scenes[number],
  size: Layout,
  time: number,
  progress: number,
  reduced: boolean,
) {
  const { mobile, w, h, visible } = size;
  const { layers, sky, effects, night, manifest } = scene;
  const ratio = ctx.canvas.width / w;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const offset = visible - h;
  const horizon = offset * (mobile ? 0.535 : 0.265);
  const desk = offset * (mobile ? 0.76 : 0.735);

  // Each sheet contains the coast, sky, window and desk in that order.
  function layer(index: number, x: number, y: number, alpha = 1) {
    const density = mobile ? 2 : 1;
    const cols = mobile ? 4 : 2;
    const sx = (index % cols) * w * density;
    const sy = Math.floor(index / cols) * h * density;
    ctx.globalAlpha = alpha;
    ctx.drawImage(layers, sx + 0.5, sy + 0.5, w * density - 1, h * density - 1, x, y, w, h);
  }

  function animate(z: number, x: number, y: number, gain = 1) {
    if (reduced || !gain) return;
    for (const fx of manifest) {
      if (z !== fx.z) continue;
      const alpha = gain * sample(fx.tracks.OPACITY, time, fx.opacity);
      if (alpha <= 0.002) continue;
      const [ox, oy, width, height] = fx.box;
      const scale = sample(fx.tracks.SCALE_XY, time, 1);
      const left = x + ox + sample(fx.tracks.TRANSLATION_X, time, 0) + (width * (1 - scale)) / 2;
      const top = y + oy + sample(fx.tracks.TRANSLATION_Y, time, 0) + (height * (1 - scale)) / 2;
      ctx.globalAlpha = alpha;
      ctx.drawImage(effects, ...fx.src, left, top, width * scale, height * scale);
    }
  }

  const p = clamp(progress);
  const skyTop = horizon - (mobile ? 46 : 54) * curve(p, 0.035, 0.99);
  const skyMix = curve(p, 0.053, 0.905);
  const fade = night ? (mobile ? 0.61 : 0.68) : mobile ? 0.32 : 0.18;
  const cloud = 1 - fade * curve(p, 0.1, 0.84);
  const back = mobile ? 0.27 : 0.04;
  layer(0, 0, horizon);
  animate(0, 0, horizon);
  layer(1, 0, skyTop, cloud * (night ? 1 : back + (1 - back) * skyMix));
  if (night) {
    const diameter = mobile ? 90 : 165;
    ctx.globalAlpha = cloud * (1 - curve(p, 0.013, 0.465));
    ctx.drawImage(
      sky,
      mobile ? 204 : 826,
      skyTop + (mobile ? 325 - offset * 0.24 : 66 - offset * 0.14),
      diameter,
      diameter,
    );
  } else if (skyMix < 1) {
    ctx.globalAlpha = (1 - skyMix) * (mobile ? 0.385 : 0.82) * cloud;
    ctx.drawImage(sky, 0, skyTop, w, h);
  }
  animate(1, 0, horizon, 1 - curve(p, 0.2, 0.68));
  layer(2, (mobile ? 158 : 350) * curve(p, 0, 0.742), desk);
  if (p < 1) {
    const x = (mobile ? 182 : 464) * curve(p, 0.373, 0.987);
    const y = desk + (mobile ? 434 : 671) * curve(p, 0.045, 0.979);
    layer(3, x, y);
    animate(2, x, y);
  }
  ctx.globalAlpha = 1;
}

export function createLandscape(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const mix = document.createElement("canvas").getContext("2d", { alpha: false });
  if (!ctx || !mix) return;

  return {
    draw(scenes: Scenes, size: Layout, time: number, progress: number, blend: number, reduced: boolean) {
      // Resize and repaint in the same frame so the browser never displays a cleared canvas.
      const { zoom, w, visible, mobile } = size;
      const ratio = Math.min(zoom * devicePixelRatio, zoom * (mobile ? 2.65 : 1.6), 2048 / w);
      const width = Math.round(w * ratio);
      const height = Math.round(visible * ratio);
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
