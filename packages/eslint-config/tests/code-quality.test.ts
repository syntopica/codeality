import { describe, expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'
import { createCodeQualityConfig } from '../src/code-quality'
import { lintProject } from './lintProject'

const lint = async (files: Record<string, string>) =>
  lintProject(
    (tsconfigRootDir) => [
      ...createBaseConfig({ tsconfigRootDir }),
      ...createCodeQualityConfig(),
    ],
    files,
  )

describe('code-quality preset', () => {
  it('applies the code-policy rules to code', async () => {
    expect(await lint({ 'helpers/x.ts': 'export const x = 1\n' })).toEqual({
      'helpers/x.ts': ['code-policy/file-kind-placement'],
    })
  })

  it('does not start linting components in a project without a Vue parser', async () => {
    expect(
      await lint({ 'docs/Theme.vue': '<template><p /></template>\n' }),
    ).toEqual({ 'docs/Theme.vue': null })
  })

  it('lets a test drive a hook from a small component', async () => {
    const harness = [
      "import { useState } from 'react'",
      '',
      'const Harness = () => {',
      '  const [count] = useState(0)',
      '  return <p>{count}</p>',
      '}',
      '',
    ]
    const results = await lint({
      'src/counter/Harness.tsx': [
        ...harness,
        'export default Harness',
        '',
      ].join('\n'),
      'src/counter/counter.test.tsx': [
        ...harness,
        "it('renders', () => {",
        '  expect(<Harness />).toBeTruthy()',
        '})',
        '',
      ].join('\n'),
    })

    const rule = 'code-policy/view-logic-separation'
    expect(results['src/counter/Harness.tsx']).toContain(rule)
    expect(results['src/counter/counter.test.tsx']).not.toContain(rule)
  })
})
