"use client";

import { useEffect } from "react";

/**
 * Inside an iframe, tell the host page how tall the form is, so the embed snippet can
 * size the frame without inner scrolling. Only a number is sent, nothing else.
 * The form's <main> is measured, not the document: the document is at least as tall as
 * the frame, so measuring it would let the frame grow but never shrink.
 */
export function EmbedResizer() {
  useEffect(() => {
    if (window.parent === window) return;
    const main = document.querySelector("main");
    if (!main) return;
    let last = 0;
    const send = () => {
      const height = Math.ceil(main.getBoundingClientRect().height);
      if (height === last) return;
      last = height;
      window.parent.postMessage({ type: "formpad:height", height }, "*");
    };
    send();
    const observer = new ResizeObserver(send);
    observer.observe(main);
    return () => observer.disconnect();
  }, []);
  return null;
}
