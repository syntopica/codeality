import { describe, expect, it } from 'vitest'

import { evaluatePredicate } from '../../src/migrations/evaluatePredicate.mjs'

const facts = {
  declared: { '@syntopica/test-quality': '^0.8.1', turbo: '^2.0.0' },
  installedVersion: async (name) =>
    ({ '@syntopica/test-quality': '0.8.1' })[name] ?? null,
  fileExists: async (path) => path === 'vitest.config.ts',
  scriptText: 'pnpm check:ci\ncodeality-test check',
  receipts: new Set(['test-quality-0.8.0-run-check']),
}

describe('evaluatePredicate', () => {
  it('evaluates every predicate of the closed set', async () => {
    const cases = [
      [{ dependencyDeclared: 'turbo' }, true],
      [{ dependencyDeclared: 'vitest' }, false],
      [
        {
          dependencyAtLeast: {
            name: '@syntopica/test-quality',
            version: '0.8.1',
          },
        },
        true,
      ],
      [
        {
          dependencyAtLeast: {
            name: '@syntopica/test-quality',
            version: '0.9.0',
          },
        },
        false,
      ],
      [{ dependencyAtLeast: { name: 'vitest', version: '1.0.0' } }, false],
      [{ fileExists: 'vitest.config.ts' }, true],
      [
        {
          scriptInvokes: { pattern: 'codeality-test( --project \\S+)? check' },
        },
        true,
      ],
      [
        { scriptInvokes: { pattern: 'codeality-test --project \\S+ check' } },
        false,
      ],
      [{ manualReceipt: 'test-quality-0.8.0-run-check' }, true],
      [{ manualReceipt: 'other' }, false],
      [
        {
          all: [
            { dependencyDeclared: 'turbo' },
            { not: { dependencyDeclared: 'vitest' } },
          ],
        },
        true,
      ],
      [
        { any: [{ dependencyDeclared: 'vitest' }, { fileExists: 'nope' }] },
        false,
      ],
    ]
    for (const [predicate, expected] of cases) {
      expect(
        await evaluatePredicate(predicate, facts),
        JSON.stringify(predicate),
      ).toBe(expected)
    }
  })

  it('an unknown predicate throws', async () => {
    await expect(
      evaluatePredicate({ shellRuns: 'rm -rf /' }, facts),
    ).rejects.toThrow(/unknown predicate/)
  })
})
