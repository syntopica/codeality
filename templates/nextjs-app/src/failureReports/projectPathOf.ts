/**
 * A file of the stack from the project's own directory on, because what comes
 * before can name a person (`/home/ana/shop/.next/server/x.js`). A file outside
 * the known directories keeps only its name.
 */
export function projectPathOf(file: string): string {
  const parts = file.split('/')
  const built = parts.findIndex((part) => part === '.next' || part === '_next')
  const start =
    built === -1
      ? parts.findLastIndex((part) =>
          ['node_modules', 'src', 'app'].includes(part),
        )
      : built
  return parts.slice(start).join('/')
}
