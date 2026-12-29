import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { librariesCheck } from '../../src/checks/npm/librariesCheck.mjs'
import { applyFixes } from '../../src/conformance/applyFixes.mjs'
import { checkVersionRanges } from '../../src/conformance/checkVersionRanges.mjs'
import { loadContext } from '../../src/conformance/loadContext.mjs'
import { buildPlan } from '../../src/install/buildPlan.mjs'
import { operationsFromLegacyFix } from '../../src/install/operationsFromLegacyFix.mjs'
import { writeTree } from './writeTree.mjs'

const NAME = '@syntopica/eslint-config'
const versions = { [NAME]: '^0.10.2' }
const workspace = `# pinned once\ncatalog:\n  '${NAME}': '^0.1.0' # old\n`
const manifest = (specifier) => ({ devDependencies: { [NAME]: specifier } })
const plain = () => writeTree({ 'package.json': manifest('^0.1.0') })
const catalogued = (specifier = 'catalog:', text = workspace) =>
  writeTree({
    'package.json': manifest(specifier),
    'pnpm-workspace.yaml': text,
  })

const judged = async (root) => {
  const ranges = checkVersionRanges(await loadContext(root, versions))
  const libraries = await librariesCheck.inspect({
    project: { path: '.', abs: root, adopted: true },
    catalogs: { npm: versions, 'npm-optional': {} },
    lookup: async () => ({ version: '0.10.2', status: 'ok' }),
  })
  return [...ranges, ...libraries]
}
const brief = (findings) =>
  findings.map(({ id, level, data }) => [id, level, data?.state])

describe('catalog: specifiers', () => {
  it('judges a catalog range as the same range in package.json', async () => {
    const found = await judged(await catalogued())
    expect(brief(found)).toEqual(brief(await judged(await plain())))
    expect(found).toHaveLength(2)
    for (const finding of found) {
      expect(finding.evidence[0].path).toBe('pnpm-workspace.yaml')
    }
  })

  it('reads a named catalog of the workspace above a member', async () => {
    const root = await writeTree({
      '.git/HEAD': '',
      'pnpm-workspace.yaml': `catalogs:\n  lint:\n    '${NAME}': ^0.1.0\n`,
      'apps/web/package.json': manifest('catalog:lint'),
    })
    const context = await loadContext(join(root, 'apps/web'), versions)
    const [finding] = checkVersionRanges(context)
    expect(finding.fix).toMatchObject({
      catalog: 'lint',
      path: '../../pnpm-workspace.yaml',
    })
  })

  it('plans the edit in the catalog, then an install', async () => {
    const root = await catalogued()
    const context = await loadContext(root, versions)
    const [{ fix }] = checkVersionRanges(context)
    const finding = { id: 'npm:version-ranges', fix: { operation: fix } }
    const operations = await operationsFromLegacyFix(finding, {
      project: { path: '.' },
      npm: context,
    })
    const plan = await buildPlan({
      collected: [{ finding, operations }],
      read: (path) => readFile(join(root, path), 'utf8'),
    })
    expect(plan.files.map(({ path, text }) => [path, text])).toEqual([
      ['pnpm-workspace.yaml', workspace.replace('^0.1.0', '^0.10.2')],
    ])
    expect(plan.commands.map(({ action }) => action)).toEqual(['install'])
  })

  it('--fix edits the catalog and leaves package.json alone', async () => {
    const root = await catalogued()
    const findings = checkVersionRanges(await loadContext(root, versions))
    await applyFixes(root, findings)
    const read = (file) => readFile(join(root, file), 'utf8')
    expect(await read('pnpm-workspace.yaml')).toContain("'^0.10.2' # old")
    expect(await read('package.json')).toContain('"catalog:"')
  })
})
