import { animate, type AnimationPlaybackControls } from "motion/react";

let activeControls: AnimationPlaybackControls | null = null;
let cleanupInterruptListeners: (() => void) | null = null;

function stopActiveScroll() {
  if (activeControls) {
    activeControls.stop();
    activeControls = null;
  }
  if (cleanupInterruptListeners) {
    cleanupInterruptListeners();
    cleanupInterruptListeners = null;
  }
}

export function smoothScrollToElement(
  target: HTMLElement | null,
  extraOffset = 0
): void {
  if (typeof window === "undefined") return;

  stopActiveScroll();

  const header = document.querySelector<HTMLElement>(".ol-header");
  const headerOffset = header ? header.getBoundingClientRect().height : 0;

  let targetY = 0;
  if (target) {
    const rect = target.getBoundingClientRect();
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    targetY = Math.min(
      maxScroll,
      Math.max(0, rect.top + window.scrollY - headerOffset - extraOffset)
    );
  }

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReduced) {
    window.scrollTo({ top: targetY, behavior: "instant" });
    return;
  }

  const startY = window.scrollY;
  const distance = Math.abs(targetY - startY);
  if (distance < 2) {
    window.scrollTo({ top: targetY, behavior: "instant" });
    return;
  }

  const duration = Math.min(0.88, Math.max(0.42, distance / 2400));

  const onInterrupt = () => stopActiveScroll();
  const onKeyDown = (event: KeyboardEvent) => {
    if (
      event.key === "ArrowUp" ||
      event.key === "ArrowDown" ||
      event.key === "PageUp" ||
      event.key === "PageDown" ||
      event.key === "Home" ||
      event.key === "End" ||
      event.key === " "
    ) {
      stopActiveScroll();
    }
  };

  window.addEventListener("wheel", onInterrupt, { passive: true });
  window.addEventListener("touchstart", onInterrupt, { passive: true });
  window.addEventListener("keydown", onKeyDown);

  cleanupInterruptListeners = () => {
    window.removeEventListener("wheel", onInterrupt);
    window.removeEventListener("touchstart", onInterrupt);
    window.removeEventListener("keydown", onKeyDown);
  };

  activeControls = animate(startY, targetY, {
    duration,
    ease: [0.22, 1, 0.36, 1],
    onUpdate: (latest) => {
      window.scrollTo({ top: latest, behavior: "instant" });
    },
    onComplete: () => {
      stopActiveScroll();
    },
  });
}

export function smoothScrollToHash(hash: string): boolean {
  if (typeof window === "undefined" || !hash.startsWith("#")) return false;

  const id = hash.slice(1);
  if (!id) {
    smoothScrollToElement(null);
    return true;
  }

  const target = document.getElementById(id);
  if (!target) return false;

  smoothScrollToElement(target, id === "ask-funnel" ? 16 : 0);
  return true;
}
