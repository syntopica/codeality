/**
 * `text` with every `from` replaced by `to`. A `from` that ends in a digit is a
 * version, and `v0.1.1` is not the start of `v0.1.10`.
 */
export function replaceVersioned(text, from, to) {
  const source = from.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')
  const end = /\d$/.test(from) ? String.raw`(?!\.?\d)` : ''
  // eslint-disable-next-line security/detect-non-literal-regexp -- escaped above
  return text.replace(new RegExp(source + end, 'g'), () => to)
}
