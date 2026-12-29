import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { drizzleJournalNotice } from '@/adapters/drizzle/journal/drizzleJournalNotice.js'
import { runDrizzleJournalChecks } from '@/adapters/drizzle/journal/runDrizzleJournalChecks.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import { configFromDocument } from '@/config/configFromDocument.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

const roots: string[] = []
afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

const journal = (...entries: [string, number][]): string =>
  JSON.stringify(
    { entries: entries.map(([tag, when], idx) => ({ idx, when, tag })) },
    null,
    2,
  )

/** A repository whose committed journal is what `origin/main` holds, when released. */
const project = (released?: string): string => {
  const root = mkdtempSync(join(tmpdir(), 'journal-'))
  roots.push(root)
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@x', ...args],
      {
        cwd: root,
      },
    )
  git('init', '-q')
  mkdirSync(join(root, 'drizzle/meta'), { recursive: true })
  if (released !== undefined) {
    writeFileSync(join(root, 'drizzle/meta/_journal.json'), released)
    git('add', '.')
    git('commit', '-qm', 'released')
    git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  }
  return root
}

const check = (root: string, text: string) => {
  writeFileSync(join(root, 'drizzle/meta/_journal.json'), text)
  return runDrizzleJournalChecks(spawnRunner, root, [])
}

const config: DbQualityConfig = configFromDocument({
  schemaVersion: 2,
  drizzle: { roots: ['src'] },
})

describe('BDB340/migration-journal-order', () => {
  const released = journal(['0000_a', 100], ['0001_b', 300])

  it('reports a new entry older than the newest released one, with both names', () => {
    const findings = check(
      project(released),
      journal(['0000_a', 100], ['0002_late', 200]),
    )
    expect(findings).toHaveLength(1)
    expect(findings[0]?.message).toContain('"0002_late"')
    expect(findings[0]?.message).toContain('released "0001_b"')
    expect(findings[0]?.line).toBeGreaterThan(1)
  })

  it('stays clean for a later entry, and reports new entries that do not rise', () => {
    const root = project(released)
    const base: [string, number][] = [
      ['0000_a', 100],
      ['0001_b', 300],
    ]
    expect(check(root, journal(...base, ['0002_c', 400]))).toEqual([])
    expect(
      check(root, journal(...base, ['0002_c', 500], ['0003_d', 400])).map(
        (finding) => finding.subject,
      ),
    ).toEqual(['0003_d'])
  })

  it('does not take another migration for the released one of the same name', () => {
    const findings = check(
      project(released),
      journal(['0000_a', 100], ['0001_b', 200]),
    )
    expect(findings.map((finding) => finding.subject)).toEqual(['0001_b'])
  })

  it('says it was skipped without a release branch', () => {
    const root = project()
    expect(check(root, journal(['0001_b', 300], ['0000_a', 100]))).toEqual([])
    expect(drizzleJournalNotice(spawnRunner, root, config)).toMatch(/skipped/)
    expect(
      drizzleJournalNotice(spawnRunner, project(released), config),
    ).toBeUndefined()
  })
})
