import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { writeMissing } from '../../src/scaffold/writeMissing.mjs'
import { writeTree } from '../npm/writeTree.mjs'

const graph = async (dependency, folders) => {
  const root = await writeTree({
    'package.json': { dependencies: { [dependency]: '^1.0.0' } },
    ...Object.fromEntries(folders.map((folder) => [`${folder}/a.ts`, ''])),
  })
  await writeMissing(root, { [dependency]: '^1.0.0' })
  const manifest = await readFile(join(root, 'package.json'), 'utf8')
  return JSON.parse(manifest).scripts['deps:graph']
}

describe('deps:graph sources', () => {
  it('covers both folders of a Next.js app', async () => {
    expect(await graph('next', ['app', 'src'])).toBe('depcruise app src')
  })

  it('covers app and server of a Nuxt app without src', async () => {
    expect(await graph('nuxt', ['app', 'server'])).toBe('depcruise app server')
  })

  it('cruises the project when it has none of the folders', async () => {
    expect(await graph('react', [])).toBe('depcruise .')
  })
})
