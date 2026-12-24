import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'
import { env, execPath } from 'node:process'

import type { VitestRun } from '@/model/VitestRun.js'
import { collectText } from '@/tools/collectText.js'
import { measuredRunEnv } from '@/tools/measuredRunEnv.js'
import { readJsonReport } from '@/tools/readJsonReport.js'
import { readLoadAverage } from '@/tools/readLoadAverage.js'
import { resolveVitestBin } from '@/tools/resolveVitestBin.js'
import { retryReporterModule } from '@/tools/retryReporterModule.js'
import { startRssSampler } from '@/tools/startRssSampler.js'
import { waitForExit } from '@/tools/waitForExit.js'

/**
 * Runs the project's own vitest with a JSON report beside the default one,
 * sampling the memory of vitest and every worker it starts once a second and
 * reading the host's load before and after, so two runs can be compared.
 */
export const runVitestMeasured = async (
  root: string,
  args: string[],
): Promise<VitestRun> => {
  const vitest = resolveVitestBin(root)
  const dir = mkdtempSync(join(tmpdir(), 'codeality-test-'))
  const reportPath = join(dir, 'report.json')
  const loadBefore = readLoadAverage()
  const started = Date.now()
  const child = spawn(
    execPath,
    [
      vitest,
      'run',
      '--reporter=default',
      '--reporter=json',
      `--reporter=${retryReporterModule()}`,
      `--outputFile.json=${reportPath}`,
      ...args,
    ],
    { cwd: root, env: measuredRunEnv(env) },
  )
  const stopSampling = startRssSampler(child.pid)
  const stdout = collectText(child.stdout)
  const stderr = collectText(child.stderr)
  const exitCode = await waitForExit(child)
  const samples = stopSampling()
  const report = readJsonReport(reportPath)
  rmSync(dir, { recursive: true, force: true })
  const wallSeconds = (Date.now() - started) / 1000
  return {
    exitCode,
    stdout: stdout(),
    stderr: stderr(),
    report,
    wallSeconds,
    rssSamplesMb: samples.rssMb,
    workerSamples: samples.descendants,
    host: {
      cpus: availableParallelism(),
      loadBefore,
      loadAfter: readLoadAverage(),
    },
  }
}
