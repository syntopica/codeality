import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { runGit } from '../git/runGit.mjs'

const IMPORT = /@import\s+(?:url\(\s*)?['"]tailwindcss['"/]/

/**
 * The Tailwind v4 entry stylesheet of a project, the CSS file that imports
 * `tailwindcss`, as a path from the project; null when it has none.
 */
export async function findTailwindCss(directory) {
  let files
  try {
    const { stdout } = await runGit(
      ['ls-files', '-coz', '--exclude-standard', '--', '*.css'],
      { cwd: directory },
    )
    files = stdout.split('\0').filter(Boolean).sort()
  } catch {
    return null
  }
  for (const file of files) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a stylesheet git lists in the project
    const text = await readFile(resolve(directory, file), 'utf8').catch(
      () => '',
    )
    if (IMPORT.test(text)) return file
  }
  return null
}
