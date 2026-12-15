import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { installFixtureHooks } from './installFixtureHooks.mjs'
import { writeFixtureLock } from './writeFixtureLock.mjs'

// Test helper: a `run` that does what pnpm would for the commands install
// plans, on a consumer fixture: `add` declares the packages and relocks,
// `update` moves the lock to `latest[name]`, `install` relocks, and
// `exec lefthook install` writes the hooks.
export function fakeManager(latest = {}) {
  return async (argv, { cwd }) => {
    const [, action, ...rest] = argv
    const names = rest.filter((arg) => !arg.startsWith('-'))
    if (action === 'exec') {
      await installFixtureHooks(cwd)
      return { code: 0, output: '' }
    }
    if (action === 'add') {
      const path = join(cwd, 'package.json')
      const manifest = JSON.parse(await readFile(path, 'utf8'))
      manifest.devDependencies ??= {}
      for (const spec of names) {
        const at = spec.lastIndexOf('@')
        manifest.devDependencies[spec.slice(0, at)] = spec.slice(at + 1)
      }
      await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`)
    }
    await writeFixtureLock(cwd, action === 'update' ? latest : {})
    return { code: 0, output: '' }
  }
}
