import { posix } from 'node:path'

/** Whether `member` is one of `paths` or lies below one, compared literally. */
export function isUnderPath(member, paths) {
  return paths.some((path) => {
    const inside = posix.relative(path, member)
    return inside !== '..' && !inside.startsWith('../')
  })
}
