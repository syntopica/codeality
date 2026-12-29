import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { env, execPath } from 'node:process'

import type { SelectedRun } from '@/model/SelectedRun.js'
import { countRanTestFiles } from '@/tools/countRanTestFiles.js'
import { jsonReporterModule } from '@/tools/jsonReporterModule.js'
import { readJsonReport } from '@/tools/readJsonReport.js'
import { repositoryDiscoveryEnv } from '@/tools/repositoryDiscoveryEnv.js'
import { resolveVitestBin } from '@/tools/resolveVitestBin.js'
import { slowTestReporterModule } from '@/tools/slowTestReporterModule.js'
import { waitForExit } from '@/tools/waitForExit.js'

/**
 * Runs the project's own vitest with its output on the terminal and a JSON
 * report on the side, so the caller learns how many test files ran a test.
 * The run ends by naming its slow tests.
 */
export const runVitestSelected = async (
  root: string,
  args: string[],
): Promise<SelectedRun> => {
  const vitest = resolveVitestBin(root)
  const dir = mkdtempSync(join(tmpdir(), 'codeality-test-'))
  const reportPath = join(dir, 'report.json')
  const child = spawn(
    execPath,
    [
      vitest,
      ...args,
      '--reporter=default',
      `--reporter=${slowTestReporterModule()}`,
      `--reporter=${jsonReporterModule(dirname(vitest))}`,
      // Not `--outputFile.json`: a config's `outputFile` string wins over it,
      // and the report would land on the project's own file.
      `--outputFile=${reportPath}`,
    ],
    {
      cwd: root,
      env: repositoryDiscoveryEnv(env),
      stdio: ['ignore', 'inherit', 'inherit'],
    },
  )
  const exitCode = await waitForExit(child)
  const report = readJsonReport(reportPath)
  rmSync(dir, { recursive: true, force: true })
  return { exitCode, testFiles: report && countRanTestFiles(report) }
}
