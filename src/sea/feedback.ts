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
