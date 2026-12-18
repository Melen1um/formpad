/**
 * Index of a "/" command: at the start or after a space, followed by a word or nothing.
 * "Yes/No" and "Yes / No" stay plain text.
 */
export function findCommand(text: string): number {
  const index = text.lastIndexOf("/");
  if (index < 0) return -1;
  if (index > 0 && !/\s/.test(text.charAt(index - 1))) return -1;
  if (/^\s/.test(text.slice(index + 1))) return -1;
  return index;
}
