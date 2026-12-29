import { spawnSync } from 'node:child_process'
import { cwd } from 'node:process'
import { detectAuditPackageManager } from './detectAuditPackageManager.mjs'
import { pnpmCommand } from './pnpmCommand.mjs'
import { readAuditReport } from './readAuditReport.mjs'
import { readBunAuditReport } from './readBunAuditReport.mjs'

export function runPackageAudit() {
  const isBun = detectAuditPackageManager(cwd()) === 'bun'
  const [command, ...args] = isBun ? ['bun'] : pnpmCommand()
  const read = isBun ? readBunAuditReport : readAuditReport
  return read(
    spawnSync(command, [...args, 'audit', '--json'], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    }),
  )
}
