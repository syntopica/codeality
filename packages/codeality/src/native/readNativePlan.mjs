import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { readProjectFile } from '../config/readProjectFile.mjs'
import { contentHash } from '../install/contentHash.mjs'
import { compareSemver } from '../versions/compareSemver.mjs'
import { nativeInitCommands } from './nativeInitCommands.mjs'
import { NATIVE_TOOLS } from './nativeTools.mjs'
import { parseNativePlan } from './parseNativePlan.mjs'

const plans = new WeakMap()

/**
 * What the ecosystem's own `init` would do to the project of `ctx`, asked
 * once per context. `run` is `install`'s command runner. Throws when the
 * tool cannot be fetched or run; the message says what to do by hand.
 */
export function readNativePlan(ctx, { run }) {
  const read = async () => {
    const { ecosystem, abs } = ctx.project
    const { name, setup } = NATIVE_TOOLS[ecosystem]
    let version = null
    if (!setup) {
      const latest = await ctx.lookup(ecosystem, name)
      if (latest.reason === 'offline') {
        throw new Error(
          `${name} init has to be downloaded; run without --offline`,
        )
      }
      version = latest.version
      // `init --json` is newer than some releases a stale index may answer.
      const known = Object.values(ctx.catalogs[ecosystem])[0]
      if (compareSemver(version, known) < 0) version = known
    }
    const scratch = await mkdtemp(join(tmpdir(), 'codeality-init-'))
    try {
      let last
      const commands = nativeInitCommands(ecosystem, { abs, version, scratch })
      for (const { argv, ...options } of commands) {
        last = await run(argv, options)
      }
      const plan = parseNativePlan(last.output, {
        abs,
        repoRoot: ctx.repo.root,
      })
      if (plan) {
        // Awaited here, or a failed read is unhandled while `finally` runs.
        return await Promise.all(
          plan
            .filter(({ disposition }) => disposition !== 'unchanged')
            .map(async (entry) => ({
              ...entry,
              base: contentHash(
                await readProjectFile(ctx.repo.root, entry.path),
              ),
            })),
        )
      }
      const said = last.output.trim().split('\n')
      const why = said.find((line) => /\berror\b/i.test(line)) ?? said.at(-1)
      throw new Error(
        `${name} init gave no plan: ${why}${setup ? `. To update it: ${setup}` : ''}`,
      )
    } finally {
      await rm(scratch, { recursive: true, force: true })
    }
  }
  if (!plans.has(ctx)) plans.set(ctx, read())
  return plans.get(ctx)
}
