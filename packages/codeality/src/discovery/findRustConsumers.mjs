import { readWorkflows } from '../conformance/readWorkflows.mjs'
import { joinContinuations } from './joinContinuations.mjs'

/**
 * Every place a repository's CI installs cargo-baseline, with what pins it:
 * `--tag cargo-baseline-v<x>` or `--version <x>` give `pinned`, `--tag`
 * and `--rev` give `ref`; neither means the install follows the default
 * branch. Read from the workflow text; nothing is run.
 */
export async function findRustConsumers(repoRoot) {
  const consumers = []
  for (const { name, text } of await readWorkflows(repoRoot)) {
    for (const { line: number, text: line } of joinContinuations(text)) {
      // The crate name, not the tag that happens to contain it.
      if (
        !/\bcargo\s+install\b/.test(line) ||
        !/\bcargo-baseline\b/.test(line.replace(/--tag[\s=]+\S+/, ''))
      ) {
        continue
      }
      const tag = /--tag[\s=]+(\S+)/.exec(line)?.[1] ?? null
      const rev = /--rev[\s=]+(\S+)/.exec(line)?.[1] ?? null
      const version =
        /--version[\s=]+(\d+\.\d+\.\d+)/.exec(line)?.[1] ??
        /cargo-baseline-v(\d+\.\d+\.\d+)/.exec(tag ?? '')?.[1] ??
        null
      consumers.push({
        workflow: name,
        line: number,
        pinned: version,
        ref: tag ?? rev,
      })
    }
  }
  return consumers
}
