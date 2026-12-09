import { spawnSync } from 'node:child_process'
import { env, execPath } from 'node:process'
import { stripVTControlCharacters } from 'node:util'

import type { Observation } from '@/model/Observation.js'
import { readLoadAverage } from '@/tools/readLoadAverage.js'
import { resolveVitestBin } from '@/tools/resolveVitestBin.js'

/** Use only a CLI that advertises doctor. Older CLIs may treat "doctor" as a test filter. */
export const vitestDoctor = (root: string, files: string[]): Observation => {
  const vitest = resolveVitestBin(root)
  const options = {
    cwd: root,
    env: { ...env, NO_COLOR: '1', FORCE_COLOR: '0' },
    encoding: 'utf8' as const,
  }
  const help = spawnSync(execPath, [vitest, '--help'], options)
  if (help.error) throw help.error
  if (!/^\s*doctor\s/m.test(help.stdout))
    return {
      name: 'vitest-doctor',
      message: 'installed Vitest does not advertise the doctor command',
      evidence: [],
    }
  const loadBefore = readLoadAverage()
  const run = spawnSync(execPath, [vitest, 'doctor', ...files], {
    ...options,
    maxBuffer: 8 * 1024 * 1024,
  })
  if (run.error) throw run.error
  const lines = stripVTControlCharacters(run.stdout)
    .split('\n')
    .map((line) => line.trim())
  return {
    name: 'vitest-doctor',
    message: `subset diagnostic exited ${String(run.status ?? -1)}; confirm candidates on the full suite before changing defaults`,
    evidence: [
      `host load ${loadBefore.toFixed(2)} to ${readLoadAverage().toFixed(2)}`,
      `files: ${JSON.stringify(files)}`,
      ...lines.filter((line) =>
        /^measuring |fails with a shuffled file order|fails with the current configuration|failed on repetition/.test(
          line,
        ),
      ),
    ],
  }
}
