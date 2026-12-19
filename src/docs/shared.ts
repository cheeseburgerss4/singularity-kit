/** Shared helpers for docs entries. */

/** Whether a hex background is light, to pick readable text over a preview. null = not a hex color (follows the page theme). */
export const isLight = (color: unknown) => {
  const m = typeof color === "string" && /^#([0-9a-f]{6})$/i.exec(color)
  if (!m) return null
  const n = parseInt(m[1], 16)
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 128
}
