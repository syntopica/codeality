import process, { argv, cwd, stderr, stdout } from 'node:process'

import { runCli } from '@/cli/runCli.js'
import { collectInventory } from '@/tools/collectInventory.js'
import { readChangedFiles } from '@/tools/readChangedFiles.js'
import { readTextFile } from '@/tools/readTextFile.js'
import { resolveRealPath } from '@/tools/resolveRealPath.js'
import { runVitestMeasured } from '@/tools/runVitestMeasured.js'
import { runVitestSelected } from '@/tools/runVitestSelected.js'
import { toolCacheTimings } from '@/tools/toolCacheTimings.js'
import { vitestDoctor } from '@/tools/vitestDoctor.js'

process.exitCode = await runCli(argv.slice(2), {
  root: cwd(),
  stdout: (text) => {
    stdout.write(text)
  },
  stderr: (text) => {
    stderr.write(text)
  },
  readText: readTextFile,
  inventory: collectInventory,
  toolCacheTimings,
  vitestDoctor,
  runVitest: runVitestMeasured,
  realPath: resolveRealPath,
  changedFiles: readChangedFiles,
  runVitestSelected,
})
