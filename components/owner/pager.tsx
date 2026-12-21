"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Previous / Next controls for a list that shows `limit` records at a time. */
export function ListPager({ page, pages, total, noun = "items", onPage }: { page: number; pages: number; total: number; noun?: string; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  return <div className="nv-pager" role="navigation" aria-label="Pagination">
    <span>Page {page} of {pages} · {total} {noun}</span>
    <div><button type="button" className="nv-pager-btn" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={14} />Previous</button><button type="button" className="nv-pager-btn" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">Next<ChevronRight size={14} /></button></div>
  </div>;
}
