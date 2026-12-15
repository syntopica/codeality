/**
 * The syntopica-codeality-py version uv.lock pins, or null when the lock
 * has no such package.
 */
export function pythonToolPin({ lock }) {
  return (
    /^name = "syntopica-codeality-py"\nversion = "([^"]+)"/m.exec(
      lock ?? '',
    )?.[1] ?? null
  )
}
