import { describe, expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'
import { createCodeQualityConfig } from '../src/code-quality'
import { createViteVueConfig } from '../src/vite-vue'
import { lintProject } from './lintProject'

const lint = async (
  component: string,
): Promise<string[] | null | undefined> => {
  const results = await lintProject(
    (tsconfigRootDir) => [
      ...createBaseConfig({ tsconfigRootDir }),
      ...createViteVueConfig({ tsconfigRootDir }),
      ...createCodeQualityConfig({ atomic: false }),
    ],
    { 'src/components/OrderSearch.vue': component },
  )
  return results['src/components/OrderSearch.vue']
}

const template = (markup: string): string =>
  `<script setup lang="ts">\nconst id = 'order-search'\n</script>\n\n<template>\n  <form :data-id="id">\n${markup}\n  </form>\n</template>\n`

describe('vite-vue preset', () => {
  it('applies the base rules to the script of a component', async () => {
    const reported = await lint(`<script setup lang="ts">
const a: any = 1
if (a == 2) console.log(a)
const load = async () => {
  await fetch('/orders')
}
load()
</script>

<template>
  <p>Orders</p>
</template>
`)

    expect(reported).toEqual(
      expect.arrayContaining([
        '@typescript-eslint/no-explicit-any',
        'eqeqeq',
        'no-console',
        '@typescript-eslint/no-floating-promises',
      ]),
    )
  })

  it('applies the size budget to a component', async () => {
    const lines = Array.from({ length: 101 }, () => '    <p>Line</p>')

    expect(await lint(template(lines.join('\n')))).toEqual(['max-lines'])
  })

  it('accepts a component that has two script blocks', async () => {
    const reported = await lint(`<script lang="ts">
export type Order = { id: string }
</script>

<script setup lang="ts">
import { ref } from 'vue'

const order = ref<Order>({ id: '1' })
</script>

<template>
  <p>{{ order.id }}</p>
</template>
`)

    expect(reported).toEqual([])
  })

  it.each([
    [
      'a for attribute',
      '    <label for="q">Search</label>\n    <input\n      id="q"\n      type="text"\n    >',
    ],
    [
      'a bound for attribute',
      '    <label :for="id">Search</label>\n    <input\n      :id="id"\n      type="text"\n    >',
    ],
    ['nesting', '    <label>Search <input type="text"></label>'],
  ])('accepts a label joined to its field by %s', async (_name, markup) => {
    expect(await lint(template(markup))).toEqual([])
  })

  it('reports a label that has no field', async () => {
    expect(await lint(template('    <label>Search</label>'))).toEqual([
      'vuejs-accessibility/label-has-for',
    ])
  })
})
