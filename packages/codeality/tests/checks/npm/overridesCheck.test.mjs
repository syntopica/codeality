import { describe, expect, it } from 'vitest'

import { overridesCheck } from '../../../src/checks/npm/overridesCheck.mjs'
import { projectCtx } from '../projectCtx.mjs'

const installed = (name, version, dependencies) => ({
  [`node_modules/.pnpm/${name.replace('/', '+')}@${version}/node_modules/${name}/package.json`]:
    JSON.stringify({
      name,
      version,
      dependencies,
      devDependencies: { bad: '1.0.0' },
    }),
})
const run = async (overrides, packages, manifest = {}) =>
  overridesCheck.inspect(
    await projectCtx({
      'package.json': JSON.stringify(manifest),
      'pnpm-workspace.yaml': `# Security\noverrides:\n${overrides}`,
      ...packages,
    }),
  )

describe('npm:overrides', () => {
  it('names an override that every asked range already admits', async () => {
    const findings = await run(`  'bad@<1.2.3': ^1.2.3 # GHSA\n`, {
      ...installed('one', '1.0.0', { bad: '^1.0.0' }),
      ...installed('@s/two', '1.0.0', { bad: '^1.2.0 || ^2.0.0' }),
    })
    expect(findings).toMatchObject([
      {
        subject: 'bad@<1.2.3',
        level: 'info',
        evidence: [{ path: 'pnpm-workspace.yaml', line: 3 }],
        actual:
          'redundant: every range asked for (^1.0.0, ^1.2.0 || ^2.0.0) already admits 1.2.3',
      },
    ])
  })

  it('names an override that changes nothing installed', async () => {
    const findings = await run(
      `  'bad@>=1.0.0 <1.2.3': ^1.2.3\n`,
      installed('one', '1.0.0', { bad: '^2.0.0' }),
    )
    expect(findings.map(({ actual }) => actual)).toEqual([
      'unused: no installed package asks for a version it changes',
    ])
  })

  it('looks only at the parent the selector names', async () => {
    const packages = {
      ...installed('one', '1.0.0', { bad: '1.0.0' }),
      ...installed('one', '2.0.0', { bad: '^1.0.0' }),
    }
    expect(await run(`  'one@2>bad': ^1.2.3\n`, packages)).toHaveLength(1)
    expect(await run(`  'one>bad': ^1.2.3\n`, packages)).toEqual([])
  })

  it.each([
    ['a parent still pins an older version', '^1.2.3', { bad: '1.0.0' }],
    [
      'a parent asks for something that is not a range',
      '^1.2.3',
      { bad: 'x:y' },
    ],
    ['the value is exact', '1.2.3', { bad: '^1.0.0' }],
    ['the value is an alias', 'npm:good@^1.2.3', { bad: '^1.0.0' }],
  ])('is silent when %s', async (_name, value, dependencies) => {
    expect(
      await run(`  bad: ${value}\n`, installed('one', '1.0.0', dependencies)),
    ).toEqual([])
  })

  it('counts what the project itself declares', async () => {
    const packages = installed('one', '1.0.0', { bad: '^1.0.0' })
    const manifest = { devDependencies: { bad: '~1.0.0' } }
    expect(await run('  bad: ^1.2.3\n', packages, manifest)).toEqual([])
  })

  it('keeps an override that holds back a newer major', async () => {
    const packages = installed('one', '1.0.0', { bad: '>=1.0.0' })
    expect(await run('  bad: ^1.15.11\n', packages)).toEqual([])
    expect(await run('  bad: ~1.15.11\n', packages)).toEqual([])
    expect(await run("  bad: '>=1.15.11'\n", packages)).toHaveLength(1)
  })

  it('is silent when nothing is installed', async () => {
    expect(await run('  bad: ^1.2.3\n', {})).toEqual([])
  })
})
