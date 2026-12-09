import type { Observation } from '@/model/Observation.js'
import type { VitestRun } from '@/model/VitestRun.js'

/** A successful multi-file run of five minutes is worth benchmarking in shards. */
export const shardingHint = (
  run: VitestRun,
  args: string[],
  scripts: Record<string, string>,
): Observation[] => {
  if (
    run.exitCode !== 0 ||
    run.wallSeconds <= 300 ||
    (run.report?.testResults.length ?? 0) < 2
  )
    return []
  if (
    args.some((arg) => /^--shard(?:=|$)/.test(arg)) ||
    Object.values(scripts).some((script) =>
      /\bvitest\b[^;&|]*?\s--shard(?:=|\s|$)/.test(script),
    )
  )
    return []
  return [
    {
      name: 'ci-sharding-candidate',
      message:
        'benchmark CI shards against this run and merge all reports before checking thresholds',
      evidence: [
        `${run.wallSeconds.toFixed(1)} s wall time; no Vitest shard argument found in this run or package scripts`,
      ],
    },
  ]
}
