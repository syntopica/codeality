import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { ManagedFile } from '@/init/ManagedFile.js'
import { PACKAGE_MANIFEST } from '@/init/PACKAGE_MANIFEST.js'
import { planPackageScript } from '@/init/planPackageScript.js'

const planFor = (script: string, force: boolean): ManagedFile => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-'))
  writeFileSync(
    join(root, PACKAGE_MANIFEST),
    JSON.stringify({ scripts: { 'db:gate': script } }),
  )
  return planPackageScript(root, force)
}

describe('planPackageScript', () => {
  it('appends the script, keeps the others, detects the three states', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    writeFileSync(
      join(root, PACKAGE_MANIFEST),
      '{\n  "name": "x",\n  "scripts": {\n    "test": "vitest"\n  }\n}\n',
    )
    const plan = planPackageScript(root, false)
    expect(plan.disposition).toBe('merge')
    expect(
      (JSON.parse(plan.content ?? '') as { scripts: unknown }).scripts,
    ).toEqual({
      test: 'vitest',
      'db:gate': 'codeality-db gate',
    })
    writeFileSync(join(root, PACKAGE_MANIFEST), plan.content ?? '')
    expect(planPackageScript(root, false).disposition).toBe('unchanged')
    writeFileSync(
      join(root, PACKAGE_MANIFEST),
      '{"scripts":{"db:gate":"something else"}}',
    )
    expect(planPackageScript(root, false).disposition).toBe('conflict')
    expect(planPackageScript(root, true).disposition).toBe('merge')
  })
  it('is unchanged without a package.json', () => {
    expect(
      planPackageScript(mkdtempSync(join(tmpdir(), 'dbq-')), false),
    ).toMatchObject({
      disposition: 'unchanged',
      detail: 'no package.json',
    })
  })
  it.each([
    'dotenv -- codeality-db gate',
    'dotenv -e .env.local -- pnpm exec codeality-db gate',
    'SUPABASE_ENV=ci codeality-db gate --json',
    'supabase start && codeality-db gate',
    'node --env-file=.env node_modules/@syntopica/db-quality/bin/codeality-db.mjs gate',
  ])('leaves a script alone that runs the gate: %s', (script) => {
    expect(planFor(script, false).disposition).toBe('unchanged')
    expect(planFor(script, true).disposition).toBe('unchanged')
  })
  it.each([
    'echo codeality-db gate',
    'dotenv -- echo codeality-db gate',
    'codeality-db gate || true',
    'codeality-db gate; exit 0',
    'codeality-db gate | tee gate.log',
    'codeality-db gate && echo done',
    'dotenv -- codeality-db check',
    'my-codeality-db gate',
    'somebody -- codeality-db gate',
    'codeality-db gate-later',
  ])('still conflicts on a script that does not: %s', (script) => {
    expect(planFor(script, false).disposition).toBe('conflict')
  })
})
