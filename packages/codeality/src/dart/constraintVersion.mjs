/**
 * The version a pub constraint pins: `0.1.0` for `0.1.0`, `^0.1.0` and
 * `>=0.1.0 <0.2.0`, quoted or followed by a YAML comment; null for anything
 * else.
 */
export function constraintVersion(written) {
  const value = written
    .replace(/(?:^|\s)#.*$/, '')
    .trim()
    .replace(/^(["'])(.*)\1$/, '$2')
  return (
    /^(?:\^|>=\s*)?(\d+\.\d+\.\d+)(?:\s*<=?\s*\d+\.\d+\.\d+)?$/.exec(
      value,
    )?.[1] ?? null
  )
}
