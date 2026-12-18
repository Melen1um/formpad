"use client";

import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Focus requests survive a render: the editor asks to focus an element that will
 * exist after the next state update (a new block, a new option).
 */
const FocusContext = createContext<(key: string) => void>(() => {});

export const useRequestFocus = () => use(FocusContext);

export function focusKey(kind: "label" | "option" | "text", ...ids: string[]) {
  return `${kind}:${ids.join(":")}`;
}

export function FocusProvider({ children }: { children: ReactNode }) {
  const pending = useRef<string | null>(null);
  const [tick, setTick] = useState(0);
  const request = useCallback((key: string) => {
    pending.current = key;
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const key = pending.current;
    if (!key) return;
    pending.current = null;
    const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-focus="${CSS.escape(key)}"]`);
    if (!el) return;
    el.focus();
    const end = el.value.length;
    el.setSelectionRange?.(end, end);
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [tick]);

  return <FocusContext value={request}>{children}</FocusContext>;
}
