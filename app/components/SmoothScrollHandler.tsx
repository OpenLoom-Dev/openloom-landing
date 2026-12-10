"use client";

import { useEffect } from "react";
import { smoothScrollToHash } from "@/lib/smoothScroll";

export function SmoothScrollHandler() {
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref) return;

      let hash = "";
      if (rawHref.startsWith("#")) {
        hash = rawHref;
      } else {
        try {
          const url = new URL(rawHref, window.location.href);
          if (
            url.origin === window.location.origin &&
            url.pathname === window.location.pathname &&
            url.hash
          ) {
            hash = url.hash;
          }
        } catch {
          return;
        }
      }

      if (!hash) return;

      const handled = smoothScrollToHash(hash);
      if (!handled) return;

      event.preventDefault();
      if (hash === "#") {
        if (window.location.hash) {
          window.history.pushState(null, "", window.location.pathname);
        }
      } else if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
