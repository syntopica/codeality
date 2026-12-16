import { describe, expect, it } from 'vitest'

import { tsconfigStrictnessCheck } from '../../../src/checks/npm/tsconfigStrictnessCheck.mjs'
import { projectCtx } from '../projectCtx.mjs'

const run = async (files) =>
  tsconfigStrictnessCheck.inspect(
    await projectCtx({ 'package.json': '{}', ...files }),
  )

describe('tsconfig:strictness', () => {
  it('reports a strict option turned off, info when it says why', async () => {
    const findings = await run({
      'tsconfig.json': `{
  "extends": "@syntopica/tsconfig/node.json",
  "compilerOptions": {
    "noImplicitReturns": false,
    // The generated client indexes by string.
    "noUncheckedIndexedAccess": false,
    "allowUnreachableCode": true,
    "strict": true,
    "module": "CommonJS"
  }
}
`,
    })
    expect(
      findings.map(({ subject, level, evidence }) => [
        subject,
        level,
        evidence[0].line,
      ]),
    ).toEqual([
      ['noUncheckedIndexedAccess', 'info', 6],
      ['noImplicitReturns', 'error', 4],
      ['allowUnreachableCode', 'error', 7],
    ])
  })

  it('reads the projects a solution root references', async () => {
    const [finding] = await run({
      'tsconfig.json':
        '{ "files": [], "references": [{ "path": "./tsconfig.app.json" }] }',
      'tsconfig.app.json':
        '{ "compilerOptions": { "strictNullChecks": false } }',
    })
    expect(finding.evidence[0].path).toBe('tsconfig.app.json')
  })
})
