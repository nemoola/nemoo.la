import { clamp, curve, type Layout } from "./motion";
import { effects, waves, stars, gulls, deskEffects, type Paint } from "./effects";

async function loadImages<Name extends string>(directory: string, names: readonly Name[]) {
  const images = {} as Record<Name, HTMLImageElement>;
  await Promise.all(
    names.map(async (name) => {
      const image = new Image();
      image.src = `/illustrations/${directory}/${name}.webp`;
      await image.decode();
      images[name] = image;
    }),
  );
  return images;
}

export async function loadScenes(mobile: boolean) {
  const directory = mobile ? "mobile" : "desktop";
  const layers = ["coast", "sky", "window", "desk"] as const;
  const [day, night, shared, cat] = await Promise.all([
    loadImages(directory + "/day", [...layers, "clouds"]),
    loadImages(directory + "/night", [...layers, "moon"]),
    loadImages("effects", effects),
    loadImages(directory, ["breath"]),
  ]);
  return { day, night, effects: { ...shared, ...cat } };
}

export type Scenes = Awaited<ReturnType<typeof loadScenes>>;

function drawScene(
  ctx: CanvasRenderingContext2D,
  scenes: Scenes,
  night: boolean,
  size: Layout,
  time: number,
  progress: number,
  reduced: boolean,
) {
  const { mobile, w, h, visibleWidth, visibleHeight, desk, deskScale } = size;
  const layers = night ? scenes.night : scenes.day;
  const scaleX = ctx.canvas.width / visibleWidth;
  const scaleY = ctx.canvas.height / visibleHeight;
  const coastX = (visibleWidth - w) * (mobile ? 0.5 : 0.7);
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.imageSmoothingEnabled = scaleX < size.density;
  ctx.imageSmoothingQuality = "high";

  function draw(image: HTMLImageElement, x: number, y: number, alpha = 1, width = w, height = h) {
    if (alpha <= 0.002) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, x, y, width, height);
  }
  function at(x: number, y: number, gain = 1): Paint {
    return (name, alpha, left, top, width, height) =>
      draw(scenes.effects[name], x + left, y + top, gain * alpha, width, height);
  }

  const p = clamp(progress);
  const horizon = size.horizon + (size.listHorizon - size.horizon) * curve(p, 0.035, 0.99);
  const skyTop = horizon - (mobile ? 46 : 54) * curve(p, 0.035, 0.99);
  const skyMix = curve(p, 0.053, 0.905);
  const fade = night ? (mobile ? 0.61 : 0.68) : mobile ? 0.32 : 0.18;
  const cloud = 1 - fade * curve(p, 0.1, 0.84);
  const back = mobile ? 0.27 : 0.04;

  draw(layers.coast, coastX, horizon);
  if (!reduced) waves(at(coastX, horizon), time, mobile);
  draw(layers.sky, coastX, skyTop, cloud * (night ? 1 : back + (1 - back) * skyMix));
  if (night) {
    const diameter = Math.min(mobile ? 90 : 165, visibleHeight * (mobile ? 0.14 : 0.205));
    const moonY = mobile
      ? 325 - horizon * 0.38
      : Math.max(66 - horizon * 0.53, visibleHeight * (size.compact ? 0.19 : 0.06) - horizon);
    draw(
      scenes.night.moon,
      coastX + (mobile ? 204 + Math.max(-25, horizon * 0.15) : 826),
      skyTop + moonY,
      cloud * (1 - curve(p, 0.013, 0.465)),
      diameter,
      diameter,
    );
  } else {
    draw(scenes.day.clouds, coastX, skyTop, (1 - skyMix) * (mobile ? 0.385 : 0.82) * cloud);
  }
  if (!reduced) {
    const animateSky = night ? stars : gulls;
    animateSky(at(coastX, horizon, 1 - curve(p, 0.2, 0.68)), time, mobile);
  }
  const windowScale = size.deskLeft > 0 ? deskScale : 1;
  draw(
    layers.window,
    visibleWidth - w * windowScale + (mobile ? 158 : 350) * curve(p, 0, 0.742),
    mobile ? Math.min(0, desk) : 0,
    1,
    w * windowScale,
    h * windowScale,
  );
  if (p < 1) {
    ctx.translate(size.deskLeft, desk);
    ctx.scale(deskScale, deskScale);
    const x = (mobile ? 182 : 464) * curve(p, 0.373, 0.987);
    const y = (mobile ? 434 : 671) * curve(p, 0.045, 0.979);
    if (size.deskLeft > 0) {
      const extra = size.deskLeft / deskScale;
      const split = 700; // The cat starts to the right of this point in the desktop illustration.
      ctx.globalAlpha = 1;
      ctx.drawImage(layers.desk, 0, 0, split, h, x - extra, y, split + extra, h);
      ctx.drawImage(layers.desk, split, 0, w - split, h, x + split, y, w - split, h);
    } else {
      draw(layers.desk, x, y);
    }
    if (!reduced) deskEffects(at(x, y), time, mobile);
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
      const { pixelsX: width, pixelsY: height } = size;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = mix.canvas.width = width;
        canvas.height = mix.canvas.height = height;
      }
      canvas.hidden = false;
      drawScene(ctx, scenes, blend === 1, size, time, progress, reduced);
      // Only composite complete environments, so occluded layers never show through.
      if (blend > 0 && blend < 1) {
        drawScene(mix, scenes, true, size, time, progress, reduced);
        ctx.resetTransform();
        ctx.globalAlpha = blend;
        ctx.drawImage(mix.canvas, 0, 0);
        ctx.globalAlpha = 1;
      }
    },
  };
}
