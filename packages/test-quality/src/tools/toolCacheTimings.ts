import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { execPath } from 'node:process'

import { ConfigError } from '@syntopica/gate-kit/ConfigError'

import type { BinManifest } from '@/model/BinManifest.js'
import type { TimedCheck } from '@/model/TimedCheck.js'
import { makeScratchDirectory } from '@/tools/makeScratchDirectory.js'
import { readLoadAverage } from '@/tools/readLoadAverage.js'
import { removeScratchDirectory } from '@/tools/removeScratchDirectory.js'

/** Both runs have identical inputs; only this invocation's private cache is reused. */
export const toolCacheTimings = (
  root: string,
  tool: 'eslint' | 'prettier',
  targets: string[],
): TimedCheck[] => {
  const local = createRequire(resolve(root, 'package.json'))
  let manifest: string
  try {
    manifest = local.resolve(`${tool}/package.json`)
  } catch {
    throw new ConfigError(`${tool} is not installed for ${root}`)
  }
  const { bin } = JSON.parse(readFileSync(manifest, 'utf8')) as BinManifest
  const entry = typeof bin === 'string' ? bin : bin[tool]
  if (!entry)
    throw new ConfigError(`installed ${tool} package has no CLI entry`)
  const scratch = makeScratchDirectory('codeality-test-cache-')
  try {
    const args = [
      join(dirname(manifest), entry),
      ...(tool === 'prettier' ? ['--check'] : []),
      '--cache',
      '--cache-strategy',
      'content',
      '--cache-location',
      join(scratch, 'cache'),
      '--',
      ...targets,
    ]
    return Array.from({ length: 2 }, () => {
      const loadBefore = readLoadAverage()
      const start = performance.now()
      const run = spawnSync(execPath, args, { cwd: root, stdio: 'ignore' })
      if (run.error) throw run.error
      return {
        seconds: (performance.now() - start) / 1000,
        loadBefore,
        loadAfter: readLoadAverage(),
        exitCode: run.status ?? -1,
      }
    })
  } finally {
    removeScratchDirectory(scratch)
  }
}
