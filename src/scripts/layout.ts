// Design anchors from the ten "海風 02" frames. CSS pixels, independent of screen density.
// prettier-ignore
const small = {
  width: 320, pad: 18, max: 352, top: 8, inset: 0,
  logo: 25, nav: 13, name: 60, body: 13, social: 15,
  heading: 34, entry: 16, detail: 13, row: 43,
  area: 0.49, sea: 0.68, list: 0.755, desk: 625,
};
// prettier-ignore
const phone = {
  width: 390, pad: 16, max: 342, top: 16, inset: 0,
  logo: 29, nav: 14, name: 74, body: 14, social: 16,
  heading: 43, entry: 18, detail: 13.5, row: 56,
  area: 0.517, sea: 0.63, list: 0.711, desk: 816,
};
// prettier-ignore
const short = {
  width: 844, pad: 54, max: 760, top: 5, inset: 82,
  logo: 25, nav: 14, name: 64, body: 14, social: 15,
  heading: 33, entry: 17, detail: 13, row: 30,
  area: 0.669, sea: 0.703, list: 0.752, desk: 528,
};
// prettier-ignore
const portrait = [
  {
    width: 600, pad: 40, max: 590, top: 18, inset: 36,
    logo: 30, nav: 15, name: 89, body: 16, social: 17,
    heading: 48, entry: 20, detail: 14, row: 53,
    area: 0.514, sea: 0.625, list: 0.71, desk: 1032,
  },
  {
    width: 834, pad: 64, max: 780, top: 30, inset: 66,
    logo: 33, nav: 16, name: 110, body: 18, social: 18,
    heading: 60, entry: 23, detail: 16, row: 71,
    area: 0.514, sea: 0.6, list: 0.678, desk: 1370,
  },
];
// prettier-ignore
const landscape = [
  {
    width: 1024, pad: 64, max: 906, top: 20, inset: 174,
    logo: 31, nav: 15, name: 102, body: 17, social: 17,
    heading: 50, entry: 21, detail: 14, row: 46,
    area: 0.59, sea: 0.631, list: 0.67, desk: 1030,
  },
  {
    width: 1440, pad: 100, max: 1096, top: 28, inset: 144,
    logo: 34, nav: 16, name: 126, body: 19, social: 18,
    heading: 63, entry: 26, detail: 16, row: 55,
    area: 0.585, sea: 0.622, list: 0.665, desk: 1260,
  },
  {
    width: 1920, pad: 120, max: 1392, top: 38, inset: 76,
    logo: 37, nav: 17, name: 142, body: 20, social: 19,
    heading: 74, entry: 28, detail: 17, row: 66,
    area: 0.59, sea: 0.6, list: 0.656, desk: 1480,
  },
  {
    width: 2648, pad: 180, max: 1696, top: 54, inset: 0,
    logo: 40, nav: 19, name: 162, body: 22, social: 21,
    heading: 83, entry: 30, detail: 18, row: 74,
    area: 0.593, sea: 0.6, list: 0.653, desk: 1992,
  },
  {
    width: 3840, pad: 240, max: 2224, top: 86, inset: 0,
    logo: 48, nav: 22, name: 204, body: 27, social: 25,
    heading: 110, entry: 38, detail: 22, row: 96,
    area: 0.59, sea: 0.596, list: 0.65, desk: 2832,
  },
];

type Frame = typeof phone;
function interpolate(frames: Frame[], width: number) {
  const next = frames.findIndex((f) => f.width >= width);
  if (next <= 0) return { ...frames[next === 0 ? 0 : frames.length - 1] };
  const a = frames[next - 1],
    b = frames[next];
  const t = (width - a.width) / (b.width - a.width);
  const frame = { ...a };
  for (const key of Object.keys(frame) as (keyof Frame)[]) frame[key] += (b[key] - a[key]) * t;
  return frame;
}

export function layout(w: number, h: number, dpr = 1) {
  const low = w >= h && h < 640;
  const mobile = !low && (w < 480 || h < 620);
  const compact = mobile && (w < 360 || h < 700);
  const tablet = !low && !mobile && (w < 720 || w <= h);
  // Extra horizontal room on ultrawide displays belongs to the landscape.
  const measure = Math.min(w, h * 1.8);
  const frame = mobile
    ? { ...(compact ? small : phone) }
    : low
      ? { ...short }
      : tablet
        ? interpolate(portrait, w)
        : interpolate(landscape, measure);
  if (mobile) {
    frame.desk = Math.min(w * 2.12, h * 1.102, frame.desk * Math.max(1, w / frame.width));
    frame.row = Math.min(frame.row, h * 0.078);
  } else if (low) {
    frame.pad = Math.min(w * 0.065, 54);
    frame.desk = Math.min(h * 1.354, w * 0.82);
    frame.name = Math.min(w * 0.09, 64);
    frame.row = Math.min(h * 0.078, 30);
  } else if (tablet) {
    frame.desk = Math.min(Math.max(frame.desk, w * 1.32), w * 1.78, h * 1.19);
    frame.pad = Math.min(frame.pad, w * 0.08);
    frame.row = Math.min(frame.row, h * 0.062);
  } else {
    frame.desk = Math.min(frame.desk, w * 1.02, h * 1.43);
    frame.inset = Math.min(frame.inset, w * 0.17);
    frame.name = Math.min(frame.name, w * 0.109);
  }
  const gutter = Math.max(frame.pad, (w - frame.max) / 2);
  const navHeight = Math.max(44, Math.round(frame.nav * 2.8));
  const headerEnd = Math.round(frame.top) + navHeight;
  const area = Math.round(h * frame.area);
  const listEnd = Math.max(
    headerEnd + (low ? 206 : mobile ? 341 : 358),
    Math.round(h * (frame.list - (low ? 0.02 : mobile ? 0.03 : 0.04))),
  );
  const ratio = Math.min(dpr, 3840 / w, 2560 / h);
  return {
    w,
    h,
    frame,
    mobile,
    compact,
    tablet,
    low,
    gutter,
    navHeight,
    headerEnd,
    area,
    listEnd,
    pixelsX: Math.round(w * ratio),
    pixelsY: Math.round(h * ratio),
    horizon: h * frame.sea,
    listHorizon: h * frame.list,
  };
}
export type Layout = ReturnType<typeof layout>;

// Compute the crop from the shoreline, keeping both the top and bottom edges covered.
export function coast(size: Layout, p: number) {
  const { w, h, mobile, tablet, frame } = size;
  const water = frame.sea + (frame.list - frame.sea) * p;
  const origin = mobile ? 0.71 : 0.651;
  const height = h * Math.max(water / origin, (1 - water) / (1 - origin), tablet ? 1.07 : 1);
  const width = Math.max(w, height * (mobile ? 390 / 844 : 1440 / 900));
  const start = (w - width) * (mobile ? 0.6 : tablet ? 0.568 : 0.5);
  // The rooftop cat is 76.2% of the way across the desktop painting.
  const end = tablet ? Math.min(0, Math.max(w - width, w * 0.768 - width * 0.762)) : start;
  return {
    x: start + (end - start) * p,
    y: h * water - height * origin,
    width,
    height,
    horizon: h * water,
  };
}
