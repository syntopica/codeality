import { LineCounter, parseDocument } from 'yaml'

/**
 * A workflow file parsed as YAML, with `lineOf(path)` giving the 1-based
 * line of any node (`['jobs', 'ci', 'steps', 2, 'run']`), so a finding can
 * point at the step. Throws on invalid YAML.
 */
export function parseWorkflow({ name, text }) {
  const lineCounter = new LineCounter()
  const document = parseDocument(text, { lineCounter })
  if (document.errors.length) {
    throw new Error(`${name}: ${document.errors[0].message}`)
  }
  const data = document.toJS() ?? {}
  return {
    name,
    on: data.on ?? null,
    jobs: data.jobs ?? {},
    // Set for an `action.yml`, which has steps and no jobs.
    runs: data.runs ?? null,
    defaults: data.defaults ?? null,
    env: data.env ?? null,
    permissions: data.permissions ?? null,
    lineOf(path) {
      const node = document.getIn(path, true)
      const offset = node?.range?.[0]
      return offset == null ? null : lineCounter.linePos(offset).line
    },
  }
}
