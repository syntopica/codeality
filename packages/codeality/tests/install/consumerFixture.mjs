import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { gitRepo } from '../gitRepo.mjs'
import { installFixtureHooks } from './installFixtureHooks.mjs'
import { writeFixtureLock } from './writeFixtureLock.mjs'

const TEMPLATE = fileURLToPath(
  new URL('../../../../templates/ts-package/', import.meta.url),
)
const CATALOG = fileURLToPath(new URL('../../catalog/', import.meta.url))

// Test fixture: `templates/ts-package` as a repository outside this one -
// every `workspace:*` replaced by its catalog range, a lock that records
// each specifier, hooks installed. `mutate(files)` edits the file map (path
// -> text) before the first commit.
export async function consumerFixture(path, mutate = () => {}) {
  const catalog = {
    ...JSON.parse(await readFile(join(CATALOG, 'npm.json'), 'utf8')),
    ...JSON.parse(await readFile(join(CATALOG, 'npm-optional.json'), 'utf8')),
  }
  const files = {}
  const tracked = execFileSync('git', ['ls-files'], {
    cwd: TEMPLATE,
    encoding: 'utf8',
  })
  for (const name of tracked.split('\n').filter(Boolean)) {
    files[name] = await readFile(join(TEMPLATE, name), 'utf8')
  }
  const manifest = JSON.parse(files['package.json'])
  for (const field of ['dependencies', 'devDependencies']) {
    for (const [name, range] of Object.entries(manifest[field] ?? {})) {
      if (range.startsWith('workspace:')) manifest[field][name] = catalog[name]
    }
  }
  manifest.packageManager = 'pnpm@10.0.0'
  files['package.json'] = `${JSON.stringify(manifest, null, 2)}\n`
  mutate(files)
  for (const [name, text] of Object.entries(files)) {
    if (text == null) delete files[name]
  }
  await gitRepo(path, files)
  await writeFixtureLock(path)
  execFileSync('git', ['add', '-A'], { cwd: path })
  execFileSync(
    'git',
    [
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      'commit',
      '-qm',
      'lock',
    ],
    { cwd: path },
  )
  await installFixtureHooks(path)
  return path
}
