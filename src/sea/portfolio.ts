import { bindFeedback } from "./feedback";
import { createLandscape, loadScenes, type Scenes } from "./landscape";
import { clamp, Daylight, layout, period, smooth } from "./motion";
import { paintTheme, positionSections, sections, typeName } from "./foreground";

export function start() {
  const root = document.documentElement;
  const stage = document.getElementById("stage")!;
  const button = document.querySelector<HTMLButtonElement>("#theme")!;
  const landscape = createLandscape(document.querySelector<HTMLCanvasElement>("#landscape")!);
  if (!landscape) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const light = new Daylight();
  let clock = performance.now();
  let started = false;
  let size = layout(innerWidth, innerHeight);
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
      typeName(active ? seconds : 0, size.mobile);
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
    const next = layout(innerWidth, innerHeight);
    // Very small windows and high browser zoom need text that can reflow.
    if (innerWidth < 320 || innerHeight < 320) {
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
    root.dataset.scene = size.mobile ? "mobile" : "desktop";
    const { w, visible, zoom, scale } = size;
    stage.style.width = w + "px";
    stage.style.height = visible + "px";
    stage.style.setProperty("--zoom", String(zoom));
    stage.style.setProperty("--scale", String(scale));
    stage.style.setProperty("--offset", -Math.min(64, (900 - visible) * 0.72) + "px");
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

  document.querySelectorAll<HTMLAnchorElement>("header a").forEach((link, to) => {
    link.addEventListener("click", (event) => {
      if (!distance || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const from = progress();
      const delta = Math.abs(to - from);
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      if (reduce.matches || delta < 0.003) {
        cancelTravel();
        window.scrollTo(0, distance * to);
      } else {
        travel = { from, to, start: performance.now(), duration: delta > 1.1 ? 1380 : 1030 };
      }
      request();
    });
  });
  window.addEventListener("hashchange", () => {
    if (!distance || location.hash === "#main") return;
    cancelTravel();
    window.scrollTo(0, distance * Math.max(0, hashIndex()));
    request();
  });
  for (const event of ["wheel", "touchstart", "pointerdown"]) {
    window.addEventListener(event, cancelTravel, { passive: true });
  }
  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if (!event.repeat && event.key.toLowerCase() === "m") toggle();
    if (["PageUp", "PageDown", "ArrowDown", "ArrowUp", "Home", "End", " "].includes(event.key))
      cancelTravel();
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
