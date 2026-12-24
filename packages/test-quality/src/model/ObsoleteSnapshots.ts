/**
 * The obsolete part of a vitest summary's snapshot block: single snapshots,
 * whole snapshot files, and the file and name lines listed under them.
 */
export type ObsoleteSnapshots = {
  count: number
  files: number
  lines: string[]
}
