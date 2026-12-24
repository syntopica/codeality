const SYNTAX = { '*': '[^/]*', '?': '[^/]', '{': '(?:', ',': '|', '}': ')' }

/**
 * A test for one directory name against one segment of a workspace pattern
 * (`*`, `app-*`, `{web,api}`). As in pnpm, a wildcard at the start does not
 * match a name that starts with a dot.
 */
export function workspaceSegment(segment) {
  const source = segment.replaceAll(/[\\^$.|+()[\]*?{},]/g, (character) =>
    Object.hasOwn(SYNTAX, character) ? SYNTAX[character] : `\\${character}`,
  )
  // eslint-disable-next-line security/detect-non-literal-regexp -- one path segment, everything but the four wildcards escaped
  const pattern = new RegExp(`^${source}$`)
  return (name) =>
    pattern.test(name) && (segment.startsWith('.') || !name.startsWith('.'))
}
