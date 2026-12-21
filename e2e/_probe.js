(() => {
  window.__s = [];
  function label(n) { if (!n) return "?"; const e = n.nodeType === 1 ? n : n.parentElement; if (!e) return "?"; const c = String((e.className && e.className.baseVal) !== undefined ? e.className.baseVal : e.className); return e.tagName.toLowerCase() + "." + c.split(" ").slice(0, 3).join(".") + ' "' + (e.textContent || "").trim().slice(0, 26) + '"'; }
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__s.push({ v: e.value, input: e.hadRecentInput, src: e.sources.slice(0, 3).map((s) => label(s.node) + " y" + Math.round(s.previousRect.y) + "->" + Math.round(s.currentRect.y) + " x" + Math.round(s.previousRect.x) + "->" + Math.round(s.currentRect.x) + " h" + Math.round(s.previousRect.height) + "->" + Math.round(s.currentRect.height)) }); }).observe({ type: "layout-shift", buffered: true });
})();
