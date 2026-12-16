import { ciEntrypoints } from './ciEntrypoints.mjs'
import { expandScripts } from './expandScripts.mjs'
import { isCoverageTestCommand } from './isCoverageTestCommand.mjs'

// Preserve the conventional test contract, unless CI runs another script that
// measures coverage (a quick `test` beside `test:coverage`). Otherwise inspect
// only named runner commands CI reaches, never unrelated release or Rust test
// scripts.
export function coverageTestScripts({
  scripts,
  workflows = [],
  runners = {},
  testConfig,
}) {
  const fromCi = ciEntrypoints(workflows, scripts)
  const entries = fromCi.length
    ? fromCi
    : ['check:ci', 'check:quality', 'check:security']
  const { names } = expandScripts(scripts, entries, runners)
  const tests = []
  for (const name of names) {
    const command = scripts[name] ?? ''
    if (isCoverageTestCommand(command, testConfig)) tests.push([name, command])
  }
  if (!scripts.test) return tests

  const measured = tests.filter(
    ([name, command]) =>
      name !== 'test' && /\s--coverage(?:=true)?(?:\s|$)/.test(command),
  )
  return fromCi.length && measured.length && !/\bcoverage\b/.test(scripts.test)
    ? measured
    : [['test', scripts.test]]
}
