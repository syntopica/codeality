import { matchesGlob } from 'node:path'

import { coveredDots } from '@/affected/coveredDots.js'

/**
 * Whether a project-relative path matches a glob of `codeality-test.json`. A
 * glob over a directory covers its dotfiles too: a fixture repository keeps
 * `.github` or `.env.example` files, and skipping one runs no test.
 */
export const matchesProjectGlob = (path: string, glob: string): boolean => {
  const pattern = glob.replace(/^(?:\.\/)+/u, '')
  return (
    matchesGlob(path, pattern) ||
    matchesGlob(coveredDots(path), coveredDots(pattern))
  )
}
