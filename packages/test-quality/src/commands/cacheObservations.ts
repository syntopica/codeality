import type { CommandIo } from '@/commands/CommandIo.js'
import type { Observation } from '@/model/Observation.js'

export const cacheObservations = (
  io: CommandIo,
  tool: 'eslint' | 'prettier',
  targets: string[],
): Observation[] => {
  if (targets.length === 0) return []
  const runs = io.toolCacheTimings(io.root, tool, targets)
  return [
    {
      name: `${tool}-cache-times`,
      message:
        'cold and warm wall times with the same targets and a private content cache',
      evidence: [
        `targets: ${JSON.stringify(targets)}`,
        ...runs.map(
          (run, index) =>
            `${index === 0 ? 'cold' : 'warm'} ${run.seconds.toFixed(2)} s, exit ${String(run.exitCode)}, host load ${run.loadBefore.toFixed(2)} to ${run.loadAfter.toFixed(2)}`,
        ),
      ],
    },
  ]
}
