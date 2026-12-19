import { createLandscape, loadScenes, type Scenes } from "./landscape";
import { clamp, Daylight, period, smooth } from "./motion";
import { layout } from "./layout";
import { applyLayout, bindFeedback, paintTheme, positionSections, sections, typeName } from "./ui";

export function start() {
  const root = document.documentElement;
  const button = document.querySelector<HTMLButtonElement>("#theme")!;
  const landscape = createLandscape(document.querySelector<HTMLCanvasElement>("#landscape")!);
  if (!landscape) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const light = new Daylight();
  let clock = performance.now();
  let started = false;
  let size = layout(innerWidth, innerHeight, devicePixelRatio);
  let scenes: Scenes | undefined;
  let loadingMobile: boolean | undefined;
  let distance = 0;
  let typing = false;
  let lastDraw = -Infinity;
  let lastProgress = -1;
  let shownProgress = 0;
  let lastBlend = -1;
  let frame = 0;
  let travel: { from: number; to: number; start: number; duration: number } | undefined;

  function request() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function progress() {
    return distance ? clamp(scrollY / (distance * 2)) * 2 : 0;
  }

  function draw(now: number) {
    frame = 0;
    const ms = Math.max(0, now - clock);
    const blend = light.now(ms);
    const changing = blend !== light.target;
    if (blend !== lastBlend) paintTheme(blend);
    if (changing) request();
    if (!distance) {
      lastBlend = blend;
      return;
    }

    let p = progress();
    if (travel) {
      const { start, from, to, duration } = travel;
      const u = reduce.matches ? 1 : clamp((now - start) / duration);
      p = from + (to - from) * smooth(u);
      window.scrollTo(0, distance * p);
      if (u === 1) travel = undefined;
      else request();
    }
    if (!reduce.matches && scenes) request();
    if (p === lastProgress && blend === lastBlend && (reduce.matches || now - lastDraw < 32)) return;
    if (p !== lastProgress) positionSections(p, size);
    const seconds = light.typingTime(ms) / 1000;
    const active = started && !reduce.matches && p < 0.465 && seconds < 2.54;
    if (lastProgress === -1 || active || typing) {
      typeName(active ? seconds : 0, size.mobile || size.tablet);
      typing = active;
    }
    if (scenes) {
      landscape!.draw(scenes, size, (ms % period) / 1000, p, blend, reduce.matches);
      if (lastProgress === -1) root.removeAttribute("data-loading");
    }
    lastDraw = now;
    lastBlend = blend;
    lastProgress = p;
    shownProgress = p;
  }

  function hashIndex() {
    return sections.findIndex((section) => location.hash === "#" + section.id);
  }

  function useDocument() {
    distance = 0;
    travel = undefined;
    root.removeAttribute("data-scene");
    root.removeAttribute("data-compact");
    root.removeAttribute("data-loading");
    document.body.style.height = "";
    sections.forEach((el) => {
      el.inert = false;
      el.removeAttribute("style");
    });
    document.querySelector("header [aria-current]")?.removeAttribute("aria-current");
    document.querySelector("h1")!.removeAttribute("style");
  }

  function resize() {
    const next = layout(innerWidth, innerHeight, devicePixelRatio);
    // Very small windows and high browser zoom need text that can reflow.
    if (innerWidth < 320 || innerHeight < 320 || (innerWidth < 480 && innerHeight < 488)) {
      useDocument();
      return;
    }
    // Mobile browsers can reposition scrollY before firing resize on rotation.
    const p = distance ? shownProgress : Math.max(0, hashIndex());
    shownProgress = p;
    size = next;
    if (loadingMobile !== size.mobile) {
      loadingMobile = size.mobile;
      const mobile = size.mobile;
      scenes = undefined;
      loadScenes(mobile)
        .then((loaded) => {
          if (loadingMobile !== mobile) return;
          scenes = loaded;
          if (!started) {
            // Begin the typing cycle when the art is decoded, even on a slow first load.
            if (!light.target && light.now(performance.now() - clock) === 0) clock = performance.now();
            started = true;
          }
          lastProgress = -1;
          request();
        })
        .catch(() => {
          if (loadingMobile !== mobile) return;
          loadingMobile = undefined;
          useDocument();
        });
    }
    applyLayout(size);
    distance = Math.max(
      460,
      Math.round(Math.min(screen.availHeight || innerHeight, 1.23 * innerHeight) * 0.93),
    );
    document.body.style.height = 2 * distance + innerHeight + "px";
    window.scrollTo(0, distance * p);
    positionSections(p, size);
    lastProgress = -1;
    request();
  }

  function toggle() {
    light.toggle(performance.now() - clock);
    button.setAttribute("aria-label", light.target ? "朝に切り替え" : "夜に切り替え");
    if (reduce.matches) light.finish();
    else {
      const ripple = button.querySelector(".ripple")!;
      ripple.getAnimations().forEach((a) => a.cancel());
      ripple.animate(
        [
          { opacity: 0, transform: "scale(.38)" },
          { opacity: 1, offset: 0.16 },
          { opacity: 0, transform: "scale(1) rotate(24deg)" },
        ],
        { duration: 510, easing: "ease-out" },
      );
    }
    request();
  }

  function cancelTravel() {
    travel = undefined;
  }

  function navigate(to: number) {
    const from = progress();
    const delta = Math.abs(to - from);
    const hash = "#" + sections[to].id;
    if (location.hash !== hash) history.pushState(null, "", hash);
    if (reduce.matches || delta < 0.003) {
      cancelTravel();
      window.scrollTo(0, distance * to);
    } else {
      travel = { from, to, start: performance.now(), duration: delta > 1.1 ? 1380 : 1030 };
    }
    request();
  }

  document.querySelectorAll<HTMLAnchorElement>("header a").forEach((link, to) => {
    link.addEventListener("click", (event) => {
      if (!distance || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(to);
    });
  });
  window.addEventListener("hashchange", () => {
    if (!distance || location.hash === "#main") return;
    cancelTravel();
    window.scrollTo(0, distance * Math.max(0, hashIndex()));
    request();
  });
  // Switching themes is independent of navigation. A drag still takes over scrolling.
  window.addEventListener("pointerdown", (event) => {
    if (!event.composedPath().includes(button)) cancelTravel();
  });
  window.addEventListener("touchmove", cancelTravel, { passive: true });
  window.addEventListener("wheel", cancelTravel, { passive: true });
  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if (event.key === " " && event.target === button) return;
    if (!event.repeat && event.key.toLowerCase() === "m") toggle();
    if (distance && !event.shiftKey && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const to = (travel?.to ?? Math.round(progress())) + step;
      if (!event.repeat && sections[to]) navigate(to);
      return;
    }
    if (["PageUp", "PageDown", "Home", "End", " "].includes(event.key)) cancelTravel();
  });
  bindFeedback(reduce);
  button.hidden = false;
  button.addEventListener("click", toggle);
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", request, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else request();
  });
  reduce.addEventListener("change", () => {
    if (reduce.matches) light.finish();
    lastProgress = -1;
    request();
  });
  resize();
}
