/** `text` without a leading byte order mark, which `JSON.parse` rejects. */
export function stripBom(text) {
  return text.replace(/^\uFEFF/, '')
}
