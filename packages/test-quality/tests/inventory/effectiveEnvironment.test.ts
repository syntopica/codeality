import { describe, expect, it } from 'vitest'

import { effectiveEnvironment } from '@/inventory/effectiveEnvironment.js'

// Vitest looks for these docblocks in this file too, so none is written out.
const VITEST = '@vitest' + '-environment'
const JEST = '@jest' + '-environment'

describe('effectiveEnvironment', () => {
  it.each([
    [`/** ${VITEST} node */`, 'node'],
    [`/** ${JEST} node */`, 'node'],
    [`// ${JEST} happy-dom`, 'happy-dom'],
    [`/** ${JEST} node */\n/** ${VITEST} happy-dom */`, 'node'],
    [`/** ${JEST}-options {"url":"x"} */`, 'jsdom'],
    ['expect(1).toBe(1)', 'jsdom'],
  ])('reads %j in a jsdom project as %s', (source, environment) => {
    expect(effectiveEnvironment(source, 'jsdom')).toBe(environment)
  })
})
