import { SNAPSHOT_COUNT_ROW } from '@/model/SNAPSHOT_COUNT_ROW.js'

/** The rows of the summary's `Snapshots` block, trimmed; the first loses its title. */
export const snapshotSummaryRows = (stdout: string): string[] => {
  const lines = stdout.split('\n').map((line) => line.trim())
  const start = lines.findLastIndex((line) =>
    /^Snapshots\s+\d+ (?:files )?\w+$/.test(line),
  )
  if (start === -1) return []
  const [title = '', ...rest] = lines.slice(start)
  const end = rest.findIndex(
    (line) => !/^[↳·]/.test(line) && !SNAPSHOT_COUNT_ROW.test(line),
  )
  return [
    title.replace(/^Snapshots\s+/, ''),
    ...(end === -1 ? rest : rest.slice(0, end)),
  ]
}
