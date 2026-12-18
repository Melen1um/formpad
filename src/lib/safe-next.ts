/** Only allow same-site relative paths as post-login destinations. */
export function safeNext(value: string | null | undefined, fallback = "/forms"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
