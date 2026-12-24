import { workspaceSegment } from './workspaceSegment.mjs'

/** Whether a workspace pattern selects `path`; `**` spans any depth. */
export function matchesWorkspacePattern(pattern, path) {
  const match = (segments, names) => {
    if (!segments.length) return names.length === 0
    const [segment, ...rest] = segments
    if (segment === '**') {
      return (
        match(rest, names) ||
        (names.length > 0 && match(segments, names.slice(1)))
      )
    }
    return (
      names.length > 0 &&
      workspaceSegment(segment)(names[0]) &&
      match(rest, names.slice(1))
    )
  }
  return match(pattern.split('/'), path.split('/'))
}
