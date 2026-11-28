"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Labels = { dialog: string; close: string; previous: string; next: string; original: string; of: string };
type Item = { full: string; thumb: string; size: string };

/**
 * One viewer per page. Any `<a data-viewer="group">` opens it; arrows walk that group in page
 * order (hidden "show more" items included). Without JavaScript the links still open the original.
 */
export function ImageViewer({ labels }: { labels: Labels }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const [items, setItems] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    function open(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[data-viewer]");
      if (!link) return;
      event.preventDefault();
      const group = document.querySelectorAll<HTMLAnchorElement>(`a[data-viewer="${CSS.escape(link.dataset.viewer ?? "")}"]`);
      const unique = Array.from(new Map(Array.from(group, (anchor) => [anchor.href, anchor])).values());
      setItems(unique.map((anchor) => ({
        full: anchor.href,
        thumb: anchor.querySelector("img")?.currentSrc ?? "",
        size: anchor.dataset.size ?? "",
      })));
      setIndex(Math.max(0, unique.findIndex((anchor) => anchor.href === link.href)));
      dialog.current?.showModal();
    }
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);

  const step = useCallback((delta: number) => {
    setIndex((current) => (items.length ? (current + delta + items.length) % items.length : 0));
  }, [items.length]);

  // Warm the next image so arrowing through a gallery doesn't wait on each download.
  useEffect(() => {
    if (items.length > 1) new Image().src = items[(index + 1) % items.length].full;
  }, [index, items]);

  const item = items[index];
  const close = () => dialog.current?.close();

  return (
    <dialog
      aria-label={labels.dialog}
      className="viewer"
      ref={dialog}
      onClick={(event) => {
        // A swipe ends with a click on the stage; it should change the image, not close the viewer.
        if (swiped.current) { swiped.current = false; return; }
        if (event.target === event.currentTarget || (event.target as Element).classList.contains("viewer-stage")) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") step(1);
        if (event.key === "ArrowLeft") step(-1);
      }}
      onPointerDown={(event) => { swipeStart.current = event.clientX; }}
      onPointerUp={(event) => {
        const start = swipeStart.current;
        swipeStart.current = null;
        swiped.current = start !== null && Math.abs(event.clientX - start) > 60;
        if (swiped.current) step(event.clientX < start! ? 1 : -1);
      }}
    >
      {item && (
        <>
          <div className="viewer-bar">
            <span>{index + 1} {labels.of} {items.length}{item.size && <small>{item.size}</small>}</span>
            <a href={item.full} target="_blank" rel="noreferrer">{labels.original}</a>
            <button type="button" onClick={close} aria-label={labels.close}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
          </div>
          <div className="viewer-stage">
            {/* The already-loaded thumbnail sits behind the full image until it arrives. */}
            <img key={item.full} src={item.full} alt="" style={item.thumb ? { backgroundImage: `url("${item.thumb}")` } : undefined} draggable={false} />
          </div>
          {items.length > 1 && (
            <>
              <button className="viewer-step viewer-prev" type="button" onClick={() => step(-1)} aria-label={labels.previous}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
              </button>
              <button className="viewer-step viewer-next" type="button" onClick={() => step(1)} aria-label={labels.next}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28"><path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
              </button>
            </>
          )}
        </>
      )}
    </dialog>
  );
}
