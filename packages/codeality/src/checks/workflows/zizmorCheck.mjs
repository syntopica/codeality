import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { readWorkflows } from '../../conformance/readWorkflows.mjs'

const ZIZMOR = 'zizmor==1.33.1'

/**
 * The high-severity findings of zizmor, the count a whole estate has to bring
 * to zero. On demand (`--only workflow:zizmor`): it downloads and runs an
 * external tool, which no other check does. A tool that is missing or cannot
 * read a workflow throws, so the finding is `unknown` and never a pass.
 */
export const zizmorCheck = (exec = promisify(execFile)) => ({
  id: 'workflow:zizmor',
  ecosystem: 'repo',
  scope: 'repository',
  onDemand: true,
  description:
    'zizmor reports no high-severity finding in the workflows. Runs only when named with --only, through `uvx`.',
  applies: () => true,
  async inspect(ctx) {
    if (!(await readWorkflows(ctx.repo.root)).length) return []
    const { stdout } = await exec(
      'uvx',
      [
        '--from',
        ZIZMOR,
        'zizmor',
        '--offline',
        '--strict-collection',
        '--no-exit-codes',
        '--format=json-v1',
        '--min-severity=high',
        '--min-confidence=medium',
        '.github/workflows',
      ],
      { cwd: ctx.repo.root, timeout: 120_000, maxBuffer: 64 * 1024 * 1024 },
    )
    return JSON.parse(stdout).map(({ ident, desc, url, locations }) => {
      const at =
        locations.find(({ symbolic }) => symbolic.kind === 'Primary') ??
        locations[0]
      const path = at.symbolic.key.Local.verbatim_path
      const line = at.concrete.location.start_point.row + 1
      return {
        id: 'workflow:zizmor',
        level: 'error',
        subject: `${ident} ${path}:${line}`,
        actual: `${ident}: ${desc}`,
        expected: 'no high-severity finding',
        evidence: [{ path, line }],
        detail: url,
      }
    })
  },
})
