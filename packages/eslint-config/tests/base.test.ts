import { describe, expect, it } from 'vitest'

import { createBaseConfig } from '../src/base'
import { lintProject } from './lintProject'

const lint = async (files: Record<string, string>) =>
  lintProject((tsconfigRootDir) => createBaseConfig({ tsconfigRootDir }), files)

const ANY = 'export const a: any = 1\n'

describe('base preset', () => {
  it('lints every TypeScript extension', async () => {
    const results = await lint({
      'src/a.ts': ANY,
      'src/b.tsx': ANY,
      'src/c.mts': ANY,
      'src/d.cts': ANY,
    })

    const reported = ['@typescript-eslint/no-explicit-any']
    expect(results).toEqual({
      'src/a.ts': reported,
      'src/b.tsx': reported,
      'src/c.mts': reported,
      'src/d.cts': reported,
    })
  })

  it('applies the shared script rules to module extensions', async () => {
    const source = 'export const same = (a: string) => a == "b"\n'

    expect(await lint({ 'src/a.mts': source, 'src/b.cts': source })).toEqual({
      'src/a.mts': ['eqeqeq'],
      'src/b.cts': ['eqeqeq'],
    })
  })

  it('lints a root config file that is outside the project', async () => {
    const results = await lint({
      'tsconfig.json': '{ "include": ["src"] }',
      'src/a.ts': 'export const a = 1\n',
      'vitest.config.mts': 'export default { test: {} }\n',
    })

    expect(results['vitest.config.mts']).toEqual([])
  })

  it('keeps interface in declaration files, where a type cannot merge', async () => {
    const results = await lint({
      'src/vite-env.d.ts':
        'interface ImportMetaEnv {\n  readonly VITE_API: string\n}\n',
      'src/matchers.d.ts':
        "declare module 'runner' {\n  interface Matchers<T = any> extends Array<T> {}\n}\n",
      'src/order.ts': 'export interface Order {\n  id: string\n}\n',
    })

    expect(results).toEqual({
      'src/vite-env.d.ts': [],
      'src/matchers.d.ts': [],
      'src/order.ts': ['@typescript-eslint/consistent-type-definitions'],
    })
  })
})
