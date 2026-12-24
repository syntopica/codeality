import { describe, expect, it } from 'vitest'

import { uncachedHookLint } from '@/rules/uncachedHookLint.js'

/** The tools reported for one script the hook reaches. */
const inScript = (script: string, scripts: Record<string, string> = {}) =>
  uncachedHookLint({
    hook: 'pre-push',
    reached: ['lint'],
    scripts: { ...scripts, lint: script },
  }).flatMap(({ evidence }) => evidence)

describe('uncachedHookLint', () => {
  it('flags eslint and prettier without a cache in a reached script', () => {
    expect(inScript('eslint . --max-warnings 0 && prettier --check .')).toEqual(
      ['lint: eslint without --cache', 'lint: prettier without --cache'],
    )
  })
  it.each([
    'eslint .',
    'pnpm exec eslint src',
    'pnpm eslint .',
    'pnpm --filter web exec eslint .',
    'yarn eslint .',
    'npx --no-install eslint .',
    'node_modules/.bin/eslint .',
    './node_modules/.bin/eslint .',
    'NODE_OPTIONS=--max-old-space-size=8192 eslint .',
    `NODE_OPTIONS='--a --b' TIMING=1 eslint .`,
    'cross-env TIMING=1 eslint .',
    'eslint . --cache-location node_modules/.cache/eslint/',
    'prettier -c .',
    'prettier -w .',
    'prettier -l .',
  ])('flags %s, and not its --cache variant', (script) => {
    expect(inScript(script)).toHaveLength(1)
    expect(inScript(`${script} --cache`)).toEqual([])
  })
  // False positives: a cache path that names the tool, a prettier that only
  // prints, a script whose name is the tool's, and a word inside an argument.
  it.each([
    'pnpm run type-check && eslint . --cache --cache-location node_modules/.cache/eslint/ && prettier --check . --cache --cache-location node_modules/.cache/prettier/',
    'prettier src/a.ts',
    'echo eslint',
    'pnpm add eslint',
  ])('passes %s', (script) => {
    expect(inScript(script)).toEqual([])
  })
  it('reads `pnpm eslint` as the package script when there is one', () => {
    const scripts = { eslint: 'eslint . --cache' }
    expect(inScript('pnpm eslint', scripts)).toEqual([])
    expect(inScript('pnpm exec eslint .', scripts)).toHaveLength(1)
  })
  it('passes scripts the hook does not reach', () => {
    expect(
      uncachedHookLint({
        hook: 'pre-push',
        reached: [],
        scripts: { lint: 'eslint .' },
      }),
    ).toEqual([])
  })
  it("reads the hook's own commands, except on the files git hands over", () => {
    const evidence = (command: string) =>
      uncachedHookLint({
        hook: 'pre-commit',
        commands: [command],
        reached: [],
        scripts: {},
      }).flatMap((finding) => finding.evidence)
    expect(evidence('pnpm exec eslint .')).toEqual([
      'pnpm exec eslint .: eslint without --cache',
    ])
    expect(
      evidence('pnpm exec eslint --max-warnings 0 {staged_files}'),
    ).toEqual([])
    expect(evidence('prettier --check {push_files}')).toEqual([])
    expect(evidence('eslint {all_files}')).toHaveLength(1)
  })
})
