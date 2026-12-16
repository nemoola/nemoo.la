import { curve, type Layout } from "./motion";

const root = document.documentElement;
const chrome = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
const nav = [...document.querySelectorAll<HTMLAnchorElement>("header a")];
export const sections = [...document.querySelectorAll<HTMLElement>("main section")];
const [profile, work, history] = sections;
const heading = profile.querySelector("h1")!;
const letters = heading.querySelectorAll<HTMLElement>(".typing span");
const indicator = document.querySelector<HTMLElement>(".indicator")!;

export function paintTheme(p: number) {
  // Ink moves through the midpoint faster than the sky to retain contrast.
  const ink = 0.43 * p + 0.57 * curve(p, 0.39, 0.61);
  const middle = (4 * p * (1 - p)) ** 12;
  const accent = curve(p, 0.405, 0.545);
  const surround = [234 - 230 * p, 245 - 225 * p, 255 - 199 * p];
  chrome.content = "#" + surround.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
  root.style.backgroundColor = chrome.content;
  root.style.setProperty("--phase", String(p));
  root.style.setProperty("--ink", ink * 100 + "%");
  root.style.setProperty("--middle", middle * 73 + "%");
  root.style.setProperty(
    "--tint",
    "rgb(" + [12 + 169 * accent, 44 + 187 * accent, 134 + 121 * accent].join(" ") + ")",
  );
  root.style.setProperty("--shade", String(0.87 * middle * curve(p, 0.402, 0.508)));
}

export function typeName(t: number, mobile: boolean) {
  const erase = 1 - curve(t, 2.165, 2.235);
  const fit = curve(t, 0.786, 1.13) * (1 - curve(t, 2.22, 2.54));
  const selection = curve(t, 1.835, 1.88) * (1 - curve(t, 2.156, 2.22));
  heading.style.transform = "scale(" + (mobile ? 1 - 0.28294 * fit : 1) + ")";
  heading.style.setProperty("--selection", String(0.32 * selection));
  heading.style.setProperty(
    "--blink",
    String(
      1 - curve(t, 0.21, 0.33) + curve(t, 0.46, 0.584) - curve(t, 1.746, 1.867) + curve(t, 2.115, 2.235),
    ),
  );
  // The caret retreats while the three glyphs fade at their original positions.
  let count = 0;
  [1.1, 1.232, 1.362].forEach((start, i) => {
    const alpha = curve(t, start, start + 0.059) * erase;
    letters[i].style.opacity = String(alpha);
    count += alpha;
  });
  heading.style.setProperty("--typed", String(count / letters.length));
}

export function positionSections(p: number, { mobile, scale }: Layout) {
  const leaving = curve(p, 0.013, 0.465);
  const arriving = curve(p, 0.32, 0.82);
  const z = curve(p - 1, 0.028, 0.972);
  const shift = mobile ? 458 : 486;
  const current = p < 0.45 ? 0 : p < 1.5 ? 1 : 2;
  sections.forEach((el, i) => {
    el.inert = i !== current;
    if (i === current) nav[i].setAttribute("aria-current", "location");
    else nav[i].removeAttribute("aria-current");
  });
  profile.style.opacity = String(1 - leaving);
  profile.style.translate = "0 " + (mobile ? -57 : -84) * scale * leaving + "px";
  work.style.opacity = String(arriving);
  work.style.translate = "0 " + (68 * (1 - arriving) - shift * z) + "px";
  history.style.translate = "0 " + shift * (1 - z) + "px";
  history.style.opacity = z === 0 ? "0" : "1";
  const bar = curve(p, 0.42, 0.84);
  const slide = curve(p - 1, 0.075, 0.925);
  indicator.style.opacity = String(bar);
  indicator.style.translate = (mobile ? 52 : 72) * slide + "px";
  indicator.style.width = (mobile ? 22 : 26) * bar + Math.sin(Math.PI * slide) * (mobile ? 11 : 17) + "px";
}
