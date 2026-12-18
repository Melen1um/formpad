const PROBE = "http://formpad.invalid";

/**
 * Only same-site relative paths are allowed as post-login destinations.
 * Control characters and backslashes are rejected outright: browsers strip or
 * normalise them, which can turn "/\t/evil.com" into "//evil.com".
 */
export function safeNext(value: string | null | undefined, fallback = "/forms"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  try {
    const url = new URL(value, PROBE);
    if (url.origin !== PROBE) return fallback;
    // Dot segments collapse during parsing ("/.//x" becomes "//x"): check the result too.
    const out = url.pathname + url.search + url.hash;
    return out.startsWith("//") ? fallback : out;
  } catch {
    return fallback;
  }
}
