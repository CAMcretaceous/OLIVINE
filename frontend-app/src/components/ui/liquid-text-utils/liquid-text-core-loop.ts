import { useEffect, useRef } from "react";

interface LoopOptions {
  enabled?: boolean;
}

export function useVisibleLoop(
  ref: React.RefObject<HTMLElement | null>,
  frame: (dt: number) => void,
  options: LoopOptions = {},
) {
  const { enabled = true } = options;
  const frameRef = useRef(frame);
  frameRef.current = frame;

  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);
  const visibleRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;

    const loop = (now: number) => {
      if (!visibleRef.current) {
        rafRef.current = null;
        return;
      }
      const dt = lastRef.current === null ? 1 / 60 : Math.min((now - lastRef.current) / 1000, 1 / 15);
      lastRef.current = now;
      frameRef.current(dt);
      rafRef.current = requestAnimationFrame(loop);
    };

    const start = () => {
      if (rafRef.current === null) {
        lastRef.current = null;
        rafRef.current = requestAnimationFrame(loop);
      }
    };
    const stop = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        visibleRef.current = visible;
        visible ? start() : stop();
      },
      { threshold: 0 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      stop();
    };
  }, [enabled, ref]);
}
