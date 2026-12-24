import { describe, expect, it } from 'vitest'

import { scriptsReachedFrom } from '@/inventory/scriptsReachedFrom.js'
import { uncachedHookLint } from '@/rules/uncachedHookLint.js'

/** The tools reported for one script the hook reaches. */
const inScript = (script: string, scripts: Record<string, string> = {}) =>
  uncachedHookLint({
    hook: 'pre-push',
    commands: ['npm run lint'],
    reached: ['lint'],
    scripts: { ...scripts, lint: script },
  }).flatMap(({ evidence }) => evidence)

/** The evidence for one hook command, given the root's package scripts. */
const inHook = (command: string, scripts: Record<string, string> = {}) =>
  uncachedHookLint({
    hook: 'pre-push',
    commands: [command],
    reached: scriptsReachedFrom([command], scripts),
    scripts,
  }).flatMap(({ evidence }) => evidence)

const UNCACHED_LINT = 'lint: eslint without --cache'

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
    expect(inHook('pnpm exec eslint .')).toEqual([
      'pnpm exec eslint .: eslint without --cache',
    ])
    expect(inHook('pnpm exec eslint --max-warnings 0 {staged_files}')).toEqual(
      [],
    )
    expect(inHook('prettier --check {push_files}')).toEqual([])
    expect(inHook('eslint {all_files}')).toHaveLength(1)
  })
  // The package manager adds the caller's arguments to the end of the script.
  it.each([
    ['pnpm lint {staged_files}', 'eslint --max-warnings 0'],
    ['yarn lint {files}', 'eslint'],
    ['npm run lint {staged_files}', 'eslint'],
    ['npm run lint -- --cache', 'eslint .'],
    ['bun run lint --cache', 'eslint .'],
    ['pnpm lint --cache', 'tsc --noEmit && eslint .'],
  ])('passes `%s` over `%s`', (command, lint) => {
    expect(inHook(command, { lint })).toEqual([])
  })
  it.each([
    ['npm run lint --cache', 'eslint .'],
    ['pnpm lint {staged_files}', 'eslint .'],
    ['pnpm lint --cache', 'eslint . && tsc --noEmit'],
    ['pnpm lint && echo --cache', 'eslint .'],
    ['pnpm lint --cache; pnpm lint', 'eslint .'],
    ['pnpm lint && pnpm lint --cache', 'eslint .'],
  ])('flags `%s` over `%s`', (command, lint) => {
    expect(inHook(command, { lint })).toEqual([UNCACHED_LINT])
  })
  it('reads the arguments one script gives another, and ends on a loop', () => {
    const scripts = {
      lint: 'eslint .',
      'lint:cached': 'npm run lint -- --cache',
      loop: 'eslint . && pnpm loop --quiet',
    }
    expect(inHook('npm run lint:cached', scripts)).toEqual([])
    expect(inHook('pnpm loop', scripts)).toEqual([
      'loop: eslint without --cache',
    ])
  })
  it.each([
    'eslint "src/**/*.+(ts|tsx)" --cache',
    `prettier --check '**/*.+(js|json)' --cache`,
    String.raw`eslint "a\"|b" --cache`,
    'tsc # eslint . && eslint .',
  ])('reads what is quoted or commented out in `%s` as text', (script) => {
    expect(inScript(script)).toEqual([])
  })
  it.each(['&&', '||', ';', '|', '&', '\n'])(
    'still splits at an unquoted %j',
    (separator) => {
      expect(inScript(`tsc ${separator} eslint .`)).toEqual([UNCACHED_LINT])
      expect(inScript(`it's ${separator} eslint .`)).toEqual([UNCACHED_LINT])
    },
  )
  it('reads the commands inside a quoted script', () => {
    const scripts = { lint: 'eslint .' }
    expect(inHook('sh -c "npm run lint && tsc"', scripts)).toEqual([
      UNCACHED_LINT,
    ])
    expect(inScript(`bash -c "tsc && eslint ."`)).toEqual([UNCACHED_LINT])
    expect(inHook('concurrently "pnpm lint --cache" "tsc"', scripts)).toEqual(
      [],
    )
  })
  it.each([
    'cd web && npm run lint',
    'cd web/ && cd src && npm run lint',
    'cd "$(git rev-parse --show-toplevel)/web" && npm run lint',
    'npm --prefix web run lint',
    'npm run lint --prefix web',
    'npm -w web run lint',
    'pnpm -C web lint',
    'pnpm --dir=web lint',
    'pnpm --filter=web lint',
    'yarn --cwd web lint',
  ])("does not read the root's script for `%s`", (command) => {
    // `web` is a script name too: a flag's value is not a script.
    expect(inHook(command, { lint: 'eslint .', web: 'eslint .' })).toEqual([])
  })
  it.each([
    'cd . && npm run lint',
    'cd "$(git rev-parse --show-toplevel)" && npm run lint',
    'cd "$(dirname "$0")/.." && npm run lint',
    'cd web && cd .. && npm run lint',
    '(cd web && npm test) && npm run lint',
    'npm --prefix=. run lint',
    'cd web && pnpm -w lint',
  ])("reads the root's script for `%s`", (command) => {
    expect(inHook(command, { lint: 'eslint .' })).toEqual([UNCACHED_LINT])
  })
  it('flags a tool run directly in another directory', () => {
    expect(inHook('cd web && eslint .')).toHaveLength(1)
    expect(
      inHook('cd web && pnpm eslint .', { eslint: 'eslint . --cache' }),
    ).toHaveLength(1)
  })
  it.each(['yarn run eslint .', 'bun run prettier --check .'])(
    'flags `%s`, which starts the installed binary',
    (command) => {
      expect(inHook(command)).toHaveLength(1)
      expect(inHook(`${command} --cache`)).toEqual([])
    },
  )
  it('reads `run eslint` as the package script when there is one', () => {
    const cached = { eslint: 'eslint . --cache' }
    expect(inHook('yarn run eslint', cached)).toEqual([])
    expect(inHook('npm run eslint', cached)).toEqual([])
    expect(inHook('npm run eslint .')).toEqual([])
  })
  it('reads the scripts around the one a hook runs, without its arguments', () => {
    const scripts = {
      pretest: 'eslint .',
      test: 'vitest run',
      posttest: 'prettier --check .',
    }
    expect(inHook('npm test -- --cache', scripts).toSorted()).toEqual([
      'posttest: prettier without --cache',
      'pretest: eslint without --cache',
    ])
  })
})
