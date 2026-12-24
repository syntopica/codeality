import type { ChangedFile } from '@/model/ChangedFile.js'
import type { Observation } from '@/model/Observation.js'
import type { SelectedRun } from '@/model/SelectedRun.js'
import type { TestFile } from '@/model/TestFile.js'
import type { TimedCheck } from '@/model/TimedCheck.js'
import type { VitestRun } from '@/model/VitestRun.js'

/** What a command needs from the outside world; tests hand in stubs. */
export type CommandIo = {
  root: string
  stdout: (text: string) => void
  stderr: (text: string) => void
  /** The file's text, or undefined when it does not exist. */
  readText: (path: string) => string | undefined
  /** The files the suite runs, optionally as `vitest --environment <name>` would. */
  inventory: (root: string, environment?: string) => TestFile[]
  toolCacheTimings: (
    root: string,
    tool: 'eslint' | 'prettier',
    targets: string[],
  ) => TimedCheck[]
  vitestDoctor: (root: string, files: string[]) => Observation
  runVitest: (root: string, args: string[]) => Promise<VitestRun>
  /** The path with its symlinks resolved, as git reports paths. */
  realPath: (path: string) => string
  /**
   * Files that differ from `base`: committed since, staged, unstaged,
   * untracked. With `staged`, only the index against HEAD.
   */
  changedFiles: (root: string, base: string, staged: boolean) => ChangedFile[]
  /** A vitest run streamed to the terminal, with the count of files it ran. */
  runVitestSelected: (root: string, args: string[]) => Promise<SelectedRun>
}
