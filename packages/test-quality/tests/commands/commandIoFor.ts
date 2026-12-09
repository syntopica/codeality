import type { CommandIo } from '@/commands/CommandIo.js'
import type { ChangedFile } from '@/model/ChangedFile.js'
import type { SelectedRun } from '@/model/SelectedRun.js'
import type { TestFile } from '@/model/TestFile.js'
import type { VitestRun } from '@/model/VitestRun.js'

/** A CommandIo over an in-memory file map, recording output and vitest runs. */
export const commandIoFor = (
  files: Record<string, string>,
  inventory: TestFile[],
  runs: VitestRun[],
  {
    changed = [],
    selected = [],
  }: { changed?: ChangedFile[]; selected?: SelectedRun[] } = {},
): CommandIo & {
  out: string[]
  err: string[]
  vitestArgs: string[][]
  selectedArgs: string[][]
} => {
  const out: string[] = []
  const err: string[] = []
  const vitestArgs: string[][] = []
  const selectedArgs: string[][] = []
  return {
    toolCacheTimings: () => {
      throw new Error('unexpected tool benchmark')
    },
    vitestDoctor: () => {
      throw new Error('unexpected doctor invocation')
    },
    root: '/repo',
    out,
    err,
    vitestArgs,
    selectedArgs,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    readText: (path) => files[path],
    inventory: () => inventory,
    runVitest: async (_root, args) => {
      vitestArgs.push(args)
      const run = runs.shift()
      if (!run) throw new Error('no vitest run stubbed')
      return Promise.resolve(run)
    },
    changedFiles: () => changed,
    runVitestSelected: async (_root, args) => {
      selectedArgs.push(args)
      const run = selected.shift()
      if (!run) throw new Error('no selected vitest run stubbed')
      return Promise.resolve(run)
    },
  }
}
