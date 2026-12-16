const FLOOR = 99

/**
 * What the two measuring scripts need: a type-coverage floor below the
 * shared one is shown as `info`, because `--at-least` is the documented way
 * to freeze a project still climbing; and `--coverage` under Vitest needs a
 * provider package, or the run stops to ask for one.
 */
export function measureFindings({ manifest, deps }) {
  const findings = []
  const evidence = [{ path: 'package.json', line: null }]
  const scripts = Object.values(manifest.scripts ?? {})
  for (const script of scripts) {
    const floor = /\btype-coverage\b.*--at-least[=\s]+(\d+(?:\.\d+)?)/.exec(
      script,
    )?.[1]
    if (floor !== undefined && Number(floor) < FLOOR) {
      findings.push({
        id: 'npm:config',
        subject: 'type-coverage',
        level: 'info',
        actual: `the type-coverage floor is ${floor}`,
        expected: `${FLOOR}`,
        evidence,
      })
    }
  }
  if (
    deps.vitest != null &&
    scripts.some((script) => /\bvitest\b.*--coverage\b/.test(script)) &&
    !['@vitest/coverage-v8', '@vitest/coverage-istanbul'].some(
      (name) => deps[name] != null,
    )
  ) {
    findings.push({
      id: 'npm:config',
      subject: 'coverage-provider',
      level: 'error',
      actual: 'Vitest runs with --coverage and no coverage provider',
      expected: '@vitest/coverage-v8 is declared',
      evidence,
      detail:
        'Add @vitest/coverage-v8 at the version of vitest to devDependencies.',
    })
  }
  return findings
}
