"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";

const PIXELS_PER_SECOND = 40;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function watchMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** A titled box that scrolls itself from top to bottom, then starts again. */
export function MovingBoard({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const { t } = useLanguage();
  const box = useRef<HTMLDivElement>(null);
  const reducedMotion = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  // Until the visitor presses the button, their device's motion setting decides.
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;

  useEffect(() => {
    const el = box.current;
    if (!el || !playing) return;
    let hovered = false;
    let holdUntil = 0;
    let atEnd = false;
    let position = el.scrollTop;
    let last = performance.now();
    let frame = 0;

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      // Capped, so a page left in the background doesn't jump on return.
      const elapsed = Math.min(now - last, 100);
      last = now;
      if (hovered || now < holdUntil || el.querySelector(":focus-visible")) return;
      const { top, bottom } = el.getBoundingClientRect();
      if (bottom < 0 || top > window.innerHeight) return;

      // The visitor scrolled it themselves, so carry on from there.
      if (Math.abs(el.scrollTop - position) > 2) position = el.scrollTop;
      if (position >= el.scrollHeight - el.clientHeight - 1) {
        if (atEnd) {
          el.scrollTo({ top: 0, behavior: "smooth" });
          position = 0;
        }
        atEnd = !atEnd;
        holdUntil = now + 2500;
        return;
      }
      position += (PIXELS_PER_SECOND * elapsed) / 1000;
      el.scrollTop = position;
    };
    frame = requestAnimationFrame(step);

    const enter = (event: PointerEvent) => {
      hovered = event.pointerType === "mouse";
    };
    const leave = () => {
      hovered = false;
    };
    const hold = () => {
      holdUntil = performance.now() + 4000;
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("touchmove", hold, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchmove", hold);
    };
  }, [playing]);

  return (
    <section
      aria-labelledby={id}
      className="flex h-[27rem] flex-col overflow-hidden rounded-lg border border-brand-950/10 bg-brand-50 shadow-soft"
    >
      <div className="relative shrink-0 bg-brand-600 px-12 py-3 text-center text-white">
        <h3 id={id} className="text-base font-bold">
          {t(title)}
        </h3>
        <button
          type="button"
          onClick={() => setChoice(!playing)}
          aria-label={t(playing ? "Pause" : "Play")}
          className="absolute inset-y-0 right-1 grid w-11 place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>
      <div
        ref={box}
        role="region"
        aria-labelledby={id}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500"
      >
        {children}
      </div>
    </section>
  );
}
