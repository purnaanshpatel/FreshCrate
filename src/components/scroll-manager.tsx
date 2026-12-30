"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Keeps links feeling right with the sticky header:
 * - A link to the page you are already on (the logo on the home page, the current menu item)
 *   scrolls back to the top instead of doing nothing.
 * - A new page always opens at the very top, unless the link points at a #section
 *   or you came back with the Back button.
 */
export function ScrollManager() {
  const pathname = usePathname();
  const fromHistory = useRef(false);
  const firstPath = useRef<string | null>(pathname);

  useEffect(() => {
    const onPop = () => (fromHistory.current = true);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    // First load or a refresh: the browser already handles scroll. Don't pull a reader who
    // started scrolling back to the top.
    if (firstPath.current === pathname) return;
    firstPath.current = null;
    // Back/Forward: let the browser put you back where you were.
    if (fromHistory.current) {
      fromHistory.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.hash) return;
      if (url.pathname !== window.location.pathname || url.search !== window.location.search) return;
      // Same page, no #section: go back to the top. Clear any old #hash so the address bar matches.
      e.preventDefault();
      if (window.location.hash) history.replaceState(history.state, "", url.pathname + url.search);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
      document.getElementById("main")?.focus({ preventScroll: true });
    }
    // Capture phase on window runs before Next's <Link> handler; preventDefault then tells
    // <Link> to skip its own navigation (its onClick prop, e.g. closing the menu, still runs).
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
