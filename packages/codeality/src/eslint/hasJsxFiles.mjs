import { runGit } from '../git/runGit.mjs'

/**
 * Whether the project has a JSX file for the accessibility rules to read. A
 * Next.js service of route handlers has none. True where git cannot tell.
 */
export async function hasJsxFiles(root) {
  try {
    const { stdout } = await runGit(
      ['ls-files', '-co', '--exclude-standard', '--', '*.tsx', '*.jsx'],
      { cwd: root },
    )
    return stdout.trim() !== ''
  } catch {
    return true
  }
}
