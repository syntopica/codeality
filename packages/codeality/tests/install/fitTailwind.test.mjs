import { parseSync } from 'oxc-parser'
import { describe, expect, it } from 'vitest'

import { fitTailwind } from '../../src/install/fitTailwind.mjs'

const CONFIG = `export default [
  ...createTailwindConfig({ cssConfigPath: './src/styles.css' }),
]
`

describe('fitTailwind', () => {
  it.each([
    "it's.css",
    '$&.css',
    String.raw`a\'}),process.exit(),({b:'.css`,
    'a\nb.css',
  ])('writes the path %j as one string', (css) => {
    const { program, errors } = parseSync(
      'eslint.config.ts',
      fitTailwind(CONFIG, css),
    )
    expect(errors).toEqual([])
    const [option] =
      program.body[0].declaration.elements[0].argument.arguments[0].properties
    expect(option.value.value).toBe(`./${css}`)
  })
})
