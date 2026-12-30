import { readdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const TEST_CONFIG = /^(?:(?:vite|vitest|jest)\.config\.|vitest\.workspace\.)/

/**
 * Whether the test runner has settings to read, so that none is written beside
 * them: in the project, or in a directory above it up to the repository root.
 * Vitest up to 4 looks upwards, and the config of a workspace covers its
 * members.
 */
export async function hasTestConfig(root, project) {
  for (let directory = project; ; directory = dirname(directory)) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a directory of the repository being adopted
    const names = await readdir(resolve(root, directory))
    if (names.some((name) => TEST_CONFIG.test(name))) return true
    if (directory === '.') return false
  }
}
