import { rmSync } from 'node:fs'

/** Deletes a directory this tool made itself, with everything in it. */
export const removeScratchDirectory = (path: string): void => {
  rmSync(path, { recursive: true, force: true })
}
