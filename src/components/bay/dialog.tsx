"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Native modal dialog: focus trap, Escape and focus return come from the platform. */
export function Modal({ onClose, className, label, children, drawer }: { onClose: () => void; className: "sheet" | "drawer"; label: string; children: ReactNode; drawer?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!, back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; if (d.open) d.close(); if (back?.isConnected) back.focus(); };
  }, []);
  return (
    <dialog ref={ref} className={className} aria-label={label} data-drawer={drawer || undefined} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {children}
    </dialog>
  );
}
