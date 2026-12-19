import { curve } from "./motion";
import type { Layout } from "./layout";

const root = document.documentElement;
const chrome = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
const nav = [...document.querySelectorAll<HTMLAnchorElement>("header a")];
export const sections = [...document.querySelectorAll<HTMLElement>("main section")];
const [profile, work, history] = sections;
const heading = profile.querySelector("h1")!;
const letters = heading.querySelectorAll<HTMLElement>(".typing span");
const indicator = document.querySelector<HTMLElement>(".indicator")!;

export function applyLayout(size: Layout) {
  const { frame, mobile, tablet, low, compact, gutter, headerEnd, navHeight, area, listEnd } = size;
  root.dataset.scene = mobile ? "phone" : tablet ? "tablet" : low ? "short" : "wide";
  root.toggleAttribute("data-compact", compact);
  const px = (key: string, value: number) => root.style.setProperty("--" + key, value + "px");
  for (const key of [
    "top",
    "inset",
    "logo",
    "nav",
    "name",
    "body",
    "social",
    "heading",
    "entry",
    "detail",
    "row",
  ] as const)
    px(key, frame[key]);
  px("gutter", gutter);
  px("nav-height", navHeight);
  px("nav-width", Math.max(44, Math.round(frame.nav * 3.45)));
  px("nav-gap", mobile ? (compact ? 0 : 5) : Math.round(frame.nav * 0.94));
  px("header-end", headerEnd);
  px("intro-center", (headerEnd + area) / 2);
  px("list-height", listEnd - headerEnd);
}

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
  heading.style.transform = "scale(" + (mobile ? 1 - 0.31 * fit : 1) + ")";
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

export function positionSections(p: number, { mobile }: Layout) {
  const leaving = curve(p, 0.013, 0.465);
  const arriving = curve(p, 0.32, 0.82);
  const z = curve(p - 1, 0.028, 0.972);
  const current = p < 0.45 ? 0 : p < 1.5 ? 1 : 2;
  sections.forEach((el, i) => {
    el.inert = i !== current;
    if (i === current) nav[i].setAttribute("aria-current", "location");
    else nav[i].removeAttribute("aria-current");
  });
  profile.style.opacity = String(1 - leaving);
  profile.style.translate = "0 " + (mobile ? -57 : -84) * leaving + "px";
  work.style.opacity = String(arriving);
  work.style.setProperty("--enter", 68 * (1 - arriving) + "px");
  work.style.setProperty("--move", String(-z));
  history.style.setProperty("--move", String(1 - z));
  history.style.opacity = z === 0 ? "0" : "1";
  const bar = curve(p, 0.42, 0.84);
  const slide = curve(p - 1, 0.075, 0.925);
  indicator.style.opacity = String(bar);
  indicator.style.translate = `calc((var(--nav-width) + var(--nav-gap)) * ${slide})`;
  indicator.style.width =
    (mobile ? 22 : 26) * bar + Math.sin(Math.PI * slide) * (mobile ? 11 : 17) + "px";
}

// Keep a short tap visible and let a new press interrupt the release.
export function bindFeedback(reduce: MediaQueryList) {
  const items = document.querySelectorAll<HTMLElement>("header a, #theme, .socials a, #work a");
  for (const item of items) {
    const row = item.closest("#work");
    const target = row ? item.firstElementChild! : item;
    const mode = item.id === "theme";
    const down = mode
      ? "translateY(0) scale(.77) rotate(-8deg)"
      : row
        ? "translate(4px,1px)"
        : "translateY(2px) scale(.92)";
    const up = mode ? "scale(1.105)" : row ? "translateX(3px)" : "translateY(-1px) scale(1.03)";
    let pressed = false;
    let begin = 0;
    let animation: Animation | undefined;

    function press() {
      if (reduce.matches || pressed) return;
      pressed = true;
      begin = performance.now();
      animation?.cancel();
      animation = target.animate(
        { transform: down },
        { duration: 90, fill: "forwards", easing: "ease-in-out" },
      );
    }

    function release() {
      if (!pressed) return;
      pressed = false;
      const delay = Math.max(0, 85 - (performance.now() - begin));
      animation?.cancel();
      if (reduce.matches) return;
      animation = target.animate(
        [
          { transform: down },
          { transform: up, offset: 0.42 },
          { transform: getComputedStyle(target).transform },
        ],
        { duration: 338, delay, fill: "backwards", easing: "ease-out" },
      );
    }
    item.addEventListener("pointerdown", (event) => {
      if (event.button === 0) press();
    });
    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") press();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave", "keyup", "blur"])
      item.addEventListener(type, release);
  }
}
