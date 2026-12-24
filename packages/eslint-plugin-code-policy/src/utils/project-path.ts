// A linted file's path from the project root, with forward slashes. Rules that
// look for a folder name must not see the folders the repository was cloned
// into. A file outside the root keeps its whole path.
export function projectPath(filename: string, cwd: string): string {
  const path = filename.replaceAll('\\', '/')
  const root = `${cwd.replaceAll('\\', '/').replace(/\/$/, '')}/`
  return path.startsWith(root) ? path.slice(root.length) : path
}
