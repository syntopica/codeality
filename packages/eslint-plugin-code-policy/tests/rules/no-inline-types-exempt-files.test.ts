import rule from '@/rules/no-inline-types-in-runtime-files.js'
import { runRuleTest } from '@tests/rule-testers/runRuleTest.js'

const code = `type Shape = { a: string }\nexport const shape = 1`

runRuleTest('no-inline-types-in-runtime-files exempt files', rule, {
  valid: [
    '/src/types/shape.ts',
    '/src/types/api/shape.ts',
    '/src/components/Card.astro',
    '/src/Button.stories.tsx',
    '/src/vite.config.mts',
    '/src/env.d.mts',
    '/src/server/proxy.ts',
  ].map((filename) => ({ code, filename })),
  invalid: ['/src/http-proxy.ts', '/src/types.ts', '/src/Card.tsx'].map(
    (filename) => ({
      code,
      filename,
      errors: [{ messageId: 'inlineTypeInRuntimeFile' as const }],
    }),
  ),
})
