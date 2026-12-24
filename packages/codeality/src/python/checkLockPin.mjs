import { compareSemver } from '../versions/compareSemver.mjs'
import { pythonToolPin } from './pythonToolPin.mjs'

const TOOL = 'syntopica-codeality-py'

/**
 * The lockfile must pin the current release of the tool.
 *
 * A consumer's uv.lock holds the version, and `uv lock --check` passes as
 * long as the range allows it - which is how two repositories sat on 0.1.0
 * and 0.1.7 through a sweep that believed it had upgraded everything. A
 * consumer on an old pin runs the old stages silently. An old pin is a warning,
 * as for npm: otherwise each release of the tool fails every consumer at once.
 * A newer pin than this CLI knows is current.
 */
export function checkLockPin({ lock, versions }) {
  const expected = versions[TOOL]
  if (!expected) return []
  if (!lock) {
    return [
      {
        id: 'py-lock',
        level: 'error',
        message: 'no uv.lock',
        detail:
          'Run `uv lock` and commit the result; CI installs with --locked.',
      },
    ]
  }
  const locked = pythonToolPin({ lock })
  if (locked && compareSemver(locked, expected) >= 0) return []
  return [
    {
      id: 'py-lock',
      level: locked ? 'warn' : 'error',
      message: `uv.lock pins ${TOOL} ${locked ?? 'nowhere'}, current is ${expected}`,
      detail: `Run \`uv lock --upgrade-package ${TOOL}\` and commit the result.`,
    },
  ]
}
