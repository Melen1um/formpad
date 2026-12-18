"use client";

import { useEffect } from "react";

/**
 * Inside an iframe, tell the host page how tall the form is, so the embed snippet can
 * size the frame without inner scrolling. Only a height is sent, nothing else.
 */
export function EmbedResizer({ slug }: { slug: string }) {
  useEffect(() => {
    if (window.parent === window) return;
    const send = () =>
      window.parent.postMessage(
        { type: "formpad:height", slug, height: Math.ceil(document.documentElement.scrollHeight) },
        "*",
      );
    send();
    const observer = new ResizeObserver(send);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [slug]);
  return null;
}
