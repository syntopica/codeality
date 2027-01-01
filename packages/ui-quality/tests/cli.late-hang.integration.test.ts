import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'

it('reports a page that hangs after it loaded and measures the next one', async () => {
  const root = mkdtempSync(join(tmpdir(), 'uiq-'))
  const site = join(root, 'site')
  mkdirSync(site)
  // Trigger the hang after navigation. Fast captures can finish before a timer fires.
  writeFileSync(
    join(site, 'late.html'),
    '<main><h1>Late</h1><button id="open" onclick="for (;;);">Open</button></main>',
  )
  writeFileSync(join(site, 'ok.html'), '<main><h1>Ok</h1></main>')
  writeFileSync(
    join(root, 'codeality-ui.json'),
    JSON.stringify({
      baseUrl: `file://${site}`,
      routes: [{ path: '/late.html', click: ['#open'] }, '/ok.html'],
      viewports: [{ width: 1440, height: 900 }],
      colorSchemes: ['light'],
      axe: { timeoutMs: 3000 },
    }),
  )
  const out: string[] = []
  const progress: string[] = []
  const code = await runCli(['check', '--json'], {
    root,
    stdout: (text: string) => out.push(text),
    stderr: (text: string) => progress.push(text),
  })
  expect(code).toBe(1)
  const report = JSON.parse(out.join('')) as {
    findings: { rule: string; route: string; message: string }[]
  }
  const failed = report.findings.filter(
    (finding) => finding.rule === 'capture-failed',
  )
  expect(failed.map((finding) => finding.route)).toEqual(['/late.html'])
  expect(failed[0]?.message).toContain('stopped responding for 8000 ms')
  expect(progress.join('')).toContain('capturing /ok.html')
}, 60_000)
