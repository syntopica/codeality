import type { StageResult } from '@/gate/StageResult.js'

/** One line per stage, then its detail: the findings, why it did not run, or what a passed stage left out. */
export const renderGateReport = (results: StageResult[]): string =>
  results
    .flatMap((result) => [
      `${result.status.padStart(22)}  ${result.name.padEnd(14)}${result.durationSeconds.toFixed(2).padStart(8)}s`,
      ...(!result.detail
        ? []
        : result.detail.split('\n').map((line) => `  ${line}`)),
    ])
    .join('\n')
