"use client";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const TOPBAR_QUERY = "(min-width: 1024px)";
function subscribe(change: () => void) { const media = window.matchMedia(TOPBAR_QUERY); media.addEventListener("change", change); return () => media.removeEventListener("change", change); }
function useTopbarSlot() { return useSyncExternalStore(subscribe, () => (window.matchMedia(TOPBAR_QUERY).matches ? document.getElementById("nv-topbar-actions") : null), () => null); }

/**
 * Page actions (buttons, tabs) shown on the right of the top bar on desktop.
 * On smaller screens the sidebar becomes a drawer and the bar is tight, so the actions stay as a compact row at the top of the page.
 */
export function TopbarActions({ children }: { children: React.ReactNode }) {
  const slot = useTopbarSlot();
  if (slot) return createPortal(children, slot);
  return <div className="nv-page-actions">{children}</div>;
}
