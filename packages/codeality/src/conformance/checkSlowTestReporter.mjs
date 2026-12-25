import semver from 'semver'

import { registryRange } from './registryRange.mjs'
import { SLOW_TEST_REPORTER } from './slowTestReporter.mjs'
import { slowTestReporterEdits } from './slowTestReporterEdits.mjs'

/**
 * Every Vitest run should end by naming its slow test files.
 *
 * Nobody reads the timings of a green run, so a file that waits thirty seconds
 * for nothing can cost that on every push for months. The reporter puts it in
 * front of whoever ran the suite, often an agent that can fix it at once.
 *
 * Asked only of a project whose `@syntopica/test-quality` range starts at a
 * version that ships it: naming it with an older one stops Vitest.
 *
 * Vitest reads reporters from the config it starts from: the one at the root,
 * or each workspace member's where the root has none with a `test` block.
 *
 * The automatic edit is for Vitest 5: before it, `configDefaults.reporters` is
 * empty, and a list with only this reporter would hide the results.
 */
export function checkSlowTestReporter({ deps, testConfig, memberTests = [] }) {
  const { package: name, since, module } = SLOW_TEST_REPORTER
  const hasTests = (suite) =>
    suite.testConfig !== null &&
    !/(?:^|\/)jest\./.test(suite.testConfig.name) &&
    /\btest\s*:\s*\{/.test(suite.testConfig.text)
  const root = { deps: deps ?? {}, testConfig }
  const suites = hasTests(root) ? [root] : memberTests.filter(hasTests)

  return suites.flatMap((suite) => {
    const { name: file, path, text } = suite.testConfig
    const range = registryRange(name, suite.deps[name])
    if (!range || semver.lt(semver.minVersion(range), since)) return []
    if (text.includes(module)) return []

    const vitest = registryRange('vitest', suite.deps.vitest)
    const listsDefaults =
      vitest !== null && semver.minVersion(vitest).major >= 5
    const edits = listsDefaults ? slowTestReporterEdits(text) : null
    return [
      {
        id: 'slow-tests',
        level: 'warn',
        message: `${file} does not name the slow tests`,
        detail:
          `Add '${module}' to \`test.reporters\`, after ` +
          '`...configDefaults.reporters`, which keeps the ones Vitest picks for ' +
          "CI and for agents. Before Vitest 5 that list is empty: write 'default' " +
          "there, and 'github-actions' for CI.",
        fix: edits ? { kind: 'insert-after', path, edits } : undefined,
      },
    ]
  })
}
