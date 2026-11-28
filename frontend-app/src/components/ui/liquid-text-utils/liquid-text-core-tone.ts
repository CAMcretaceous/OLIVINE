import { useEffect, useState } from "react";
import { type BjorkTone } from "./liquid-text-core-palette";

export function useBjorkTone(tone: BjorkTone | undefined): BjorkTone {
  const [resolved, setResolved] = useState<BjorkTone>(tone ?? "dark");

  useEffect(() => {
    if (tone) {
      setResolved(tone);
      return;
    }
    // Auto-detect from prefers-color-scheme
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setResolved(mq.matches ? "dark" : "light");
    const handler = (e: MediaQueryListEvent) => {
      setResolved(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [tone]);

  return resolved;
}
