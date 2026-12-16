import { expandScripts } from './expandScripts.mjs'

const NODE_TEST = /\b(?:node|tsx)\s(?:[^&|;]*\s)?--test(?=\s|$)[^&|;]*/
const MEASURES = /\s--experimental-test-coverage\b/
const ENFORCES = /\s--test-coverage-(?:lines|branches|functions)=[1-9]/

/**
 * Coverage of a `test` script that runs Node's own test runner, which takes
 * its thresholds as flags and has no config file. Returns null when the
 * script runs another one.
 */
export function checkNodeTestCoverage({ scripts, runners }) {
  const { text } = expandScripts(scripts, ['test'], runners)
  const command = NODE_TEST.exec(text)?.[0]
  if (!command || /\b(?:vitest|jest)\b/.test(text)) return null
  const findings = []
  if (!MEASURES.test(command)) {
    findings.push({
      id: 'coverage-run',
      level: 'error',
      message: '`test` does not produce a coverage report',
      detail: 'Add `--experimental-test-coverage` to the `--test` command.',
    })
  }
  if (!ENFORCES.test(command)) {
    findings.push({
      id: 'coverage-thresholds',
      level: 'error',
      message: 'no coverage threshold in the `--test` command',
      detail:
        'Add `--test-coverage-lines=<n>` (and `-branches`, `-functions`) at ' +
        'what the suite reaches today.',
    })
  }
  return findings
}
