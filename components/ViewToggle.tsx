"use client";

import { useEffect, useState } from "react";

export type FeedView = "list" | "tiles";
const KEY = "tw-feed-view";

/** Switches "On the lift" between list (default) and tiles, and remembers the choice. */
export default function ViewToggle() {
  const [view, setView] = useState<FeedView>("list");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the saved choice after mount
    if (saved === "tiles") setView("tiles");
  }, []);

  function choose(next: FeedView) {
    if (next === view) return;
    const apply = () => {
      setView(next);
      document.documentElement.dataset.feedView = next;
      localStorage.setItem(KEY, next);
    };
    // Animate the layout change where the browser supports view transitions.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && document.startViewTransition) {
      // Marks this as a layout swap so the whole feed crossfades (page navigations animate differently).
      const root = document.documentElement;
      root.dataset.vt = "layout";
      document.startViewTransition(apply).finished.finally(() => delete root.dataset.vt);
    } else apply();
  }

  return (
    <div className="view-toggle" role="group" aria-label="Layout" data-view={view}>
      <span className="view-toggle__thumb" aria-hidden="true" />
      <button type="button" aria-pressed={view === "list"} onClick={() => choose("list")} title="List view">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <rect x="1" y="2" width="14" height="2.4" />
          <rect x="1" y="6.8" width="14" height="2.4" />
          <rect x="1" y="11.6" width="14" height="2.4" />
        </svg>
        <span>List</span>
      </button>
      <button type="button" aria-pressed={view === "tiles"} onClick={() => choose("tiles")} title="Tile view">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <rect x="1" y="1" width="6" height="6" />
          <rect x="9" y="1" width="6" height="6" />
          <rect x="1" y="9" width="6" height="6" />
          <rect x="9" y="9" width="6" height="6" />
        </svg>
        <span>Tiles</span>
      </button>
    </div>
  );
}
