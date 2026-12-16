import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { composedSubpaths } from '../src/scaffold/composedSubpaths.mjs'
import { ESLINT_SUBPATH_PEERS } from '../src/scaffold/eslintSubpathPeers.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const manifest = async (directory) =>
  JSON.parse(await readFile(resolve(root, directory, 'package.json'), 'utf8'))

const templates = []
for (const name of await readdir(resolve(root, 'templates'))) {
  try {
    const { devDependencies } = await manifest(`templates/${name}`)
    templates.push([name, devDependencies])
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error
  }
}

// Inside this workspace a plugin another package declares still resolves, so
// a template that forgets one lints here and crashes in a copied project.
describe('template ESLint peers', () => {
  it.each(templates)('%s declares every plugin it loads', async (name, dev) => {
    const { dependencies, peerDependencies, peerDependenciesMeta } =
      await manifest('packages/eslint-config')
    const subpaths = await composedSubpaths(resolve(root, 'templates', name))
    const needed = [
      ...subpaths.flatMap((subpath) => ESLINT_SUBPATH_PEERS[subpath] ?? []),
      ...Object.keys(peerDependencies).filter(
        (peer) => !peerDependenciesMeta[peer]?.optional,
      ),
    ]
    expect(needed.filter((peer) => !dev[peer] && !dependencies[peer])).toEqual(
      [],
    )
  })
})
