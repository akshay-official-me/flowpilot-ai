"use client";
import { useEffect, useLayoutEffect, useRef, type TextareaHTMLAttributes } from "react";

/** A reply editor that is always as tall as its text, so the sign-off is never behind an inner scrollbar. */
export function DraftBox(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fit = () => {
    const el = ref.current;
    if (!el || !el.clientWidth) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  };
  useLayoutEffect(fit, [p.value]);
  useEffect(() => {
    // Width changes (rotation, drawer opening) and late web fonts both re-wrap the text.
    let width = 0;
    const ro = new ResizeObserver(([e]) => { if (e.contentRect.width !== width) { width = e.contentRect.width; fit(); } });
    ro.observe(ref.current!);
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);
  return <textarea ref={ref} rows={5} {...p} style={{ overflow: "hidden", resize: "none" }} />;
}
