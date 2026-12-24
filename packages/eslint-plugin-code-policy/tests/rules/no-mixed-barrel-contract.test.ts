import rule from '@/rules/no-mixed-barrel.js'
import { runRuleTest } from '@tests/rule-testers/runRuleTest.js'
import { describe, expect, it } from 'vitest'

const BARREL_FILE = '/src/feature/index.ts'

describe('no-mixed-barrel metadata', () => {
  it('declares the exact rule contract', () => {
    expect(rule.name).toBe('no-mixed-barrel')
    expect(Reflect.get(rule, 'defaultOptions')).toEqual([])
    expect(rule.meta).toEqual({
      type: 'problem',
      docs: {
        description:
          'Disallow barrel files (index.*) that mix re-exports from other modules with inline declarations.',
        url: 'https://github.com/syntopica/codeality/blob/main/packages/eslint-plugin-code-policy/docs/rules/no-mixed-barrel.md',
      },
      schema: [],
      messages: {
        mixedBarrel:
          'Barrel file mixes re-exports from other modules with inline {{kind}} declarations. Either keep this file as a pure barrel (re-exports only) or move inline declarations to their own files.',
      },
    })
  })
})

runRuleTest('no-mixed-barrel statements', rule, {
  valid: [
    // An import is not an inline declaration, even beside a re-export.
    {
      code: `import { a } from './a'\nexport * from './b'\nexport { a }`,
      filename: BARREL_FILE,
    },
    {
      code: `import { Button } from './Button'\nexport * from './types'\nexport default Button`,
      filename: BARREL_FILE,
    },
  ],
  invalid: [
    {
      code: `export * from './a'\nconst one = 1\nfunction two() {}\nclass Three {}\ntype Four = 1\nexport { one, two, Three }\nexport type { Four }`,
      filename: BARREL_FILE,
      errors: ['value', 'function', 'class', 'type'].map((kind) => ({
        messageId: 'mixedBarrel' as const,
        data: { kind },
      })),
    },
    {
      code: `export * from './a'\nconst one = 1\nexport default one`,
      filename: BARREL_FILE,
      errors: [{ messageId: 'mixedBarrel', data: { kind: 'default' } }],
    },
  ],
})
