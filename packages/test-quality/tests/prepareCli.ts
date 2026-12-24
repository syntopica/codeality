import { execFileSync } from 'node:child_process'
import { copyFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { fixturePath } from '@tests/fixturePath.js'

/** Builds the CLI once for every integration file, and gives the suite fixture its manifest. */
export default (): (() => void) => {
  const suite = fixturePath('suite')
  copyFileSync(join(suite, 'manifest.json'), join(suite, 'package.json'))
  execFileSync('pnpm', ['build'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdio: 'ignore',
  })
  return () => {
    rmSync(join(suite, 'package.json'), { force: true })
  }
}
