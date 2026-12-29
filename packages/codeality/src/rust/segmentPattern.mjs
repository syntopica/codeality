/** The expression for one path segment of a Cargo member glob. */
export function segmentPattern(segment) {
  const source = segment.replaceAll(
    /\[[^\]]+\]|\*+|[$()+.?[\\\]^{|}]/g,
    (part) => {
      if (part.startsWith('*')) return '.*'
      if (part === '?') return '.'
      if (part.length === 1) return `\\${part}`
      return part.replace('[!', '[^')
    },
  )
  // eslint-disable-next-line security/detect-non-literal-regexp -- every special character of the glob is escaped above
  return new RegExp(`^${source}$`)
}
