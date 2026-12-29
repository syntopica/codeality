import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { STATE_DIR } from '@/config/STATE_DIR.js'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui disclosure states', () => {
  it('captures independently mounted tray rows, up to four enabled disclosures', async () => {
    const project = mkdtempSync(join(tmpdir(), 'uiq-disclosures-'))
    try {
      const findings = await fixtureFindings(
        { routes: ['/disclosures.html'] },
        project,
      )
      expect(readdirSync(join(project, STATE_DIR, 'screens'))).toHaveLength(5)
      expect(
        findings.filter((finding) => finding.rule === 'capture-failed'),
      ).toEqual([])
      const dates = findings.filter((finding) => finding.rule === 'date-locale')
      expect(dates.map((finding) => finding.subject).toSorted()).toEqual([
        'time#date-1',
        'time#date-2',
        'time#date-3',
        'time#date-4',
      ])
      for (const date of dates) {
        expect(date.screens).toHaveLength(1)
        expect(date.screens[0]).toContain('disclosure')
      }
    } finally {
      rmSync(project, { recursive: true, force: true })
    }
  }, 120_000)

  it('captures a button that is removed once it has opened', async () => {
    const findings = await fixtureFindings({ routes: ['/show-more.html'] })
    expect(
      findings.filter((finding) => finding.rule === 'capture-failed'),
    ).toEqual([])
    const date = findings.find((finding) => finding.rule === 'date-locale')
    expect(date?.screens[0]).toContain('disclosure')
  }, 120_000)

  it('still fails a disclosure button that opens nothing', async () => {
    const findings = await fixtureFindings({
      routes: ['/dead-disclosure.html'],
    })
    expect(findings.map((finding) => finding.rule)).toContain('capture-failed')
  }, 120_000)
})
