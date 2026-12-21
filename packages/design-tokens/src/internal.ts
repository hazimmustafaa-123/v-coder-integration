// Small helpers shared by the modules; not part of the public surface.

/** Lower-cases and trims a value and collapses inner spaces, so `#ABCDEF` equals `#abcdef` and `0  1px` equals `0 1px`. */
export function normaliseValue(v: string): string {
  return v.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Normalises line endings and trailing spaces, so a file checked out with CRLF on Windows still compares equal. */
export function normaliseText(s: string): string {
  return s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/[ \t]+$/, '')).join('\n').replace(/\n+$/, '\n');
}
