import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { STATE_DIR } from '@/config/STATE_DIR.js'

import { fixtureFindings } from './fixtureFindings.js'

const CAPTURE_FAILED = 'capture-failed'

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
        findings.filter((finding) => finding.rule === CAPTURE_FAILED),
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
      findings.filter((finding) => finding.rule === CAPTURE_FAILED),
    ).toEqual([])
    const date = findings.find((finding) => finding.rule === 'date-locale')
    expect(date?.screens[0]).toContain('disclosure')
  }, 120_000)

  it('still fails a disclosure button that opens nothing', async () => {
    const findings = await fixtureFindings({
      routes: ['/dead-disclosure.html'],
    })
    expect(findings.map((finding) => finding.rule)).toContain(CAPTURE_FAILED)
  }, 120_000)

  it('finds a button again when its controlled id changes on each load', async () => {
    const runs = []
    for (let run = 0; run < 2; run += 1) {
      const project = mkdtempSync(join(tmpdir(), 'uiq-disclosures-'))
      try {
        const findings = await fixtureFindings(
          { routes: ['/random-disclosure.html'] },
          project,
        )
        expect(
          findings.filter((finding) => finding.rule === CAPTURE_FAILED),
        ).toEqual([])
        expect(findings.map((finding) => finding.rule)).toContain('date-locale')
        runs.push(readdirSync(join(project, STATE_DIR, 'screens')).toSorted())
      } finally {
        rmSync(project, { recursive: true, force: true })
      }
    }
    expect(runs[0]).toHaveLength(2)
    expect(runs[1]).toEqual(runs[0])
  }, 120_000)
})
