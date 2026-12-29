import {
  lstatSync,
  readFileSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createUpgradeFixture } from './createUpgradeFixture'

const STAMP = { '@syntopica/demo': '0.1.0' }

describe('baseline-changes', () => {
  it('prints action required first, then the notes of every release passed', () => {
    const fixture = createUpgradeFixture({ installed: '0.2.0', stamp: STAMP })
    const { status, stdout } = fixture.run()
    expect(status).toBe(0)
    expect(stdout.indexOf('ACTION REQUIRED')).toBeLessThan(
      stdout.indexOf('Changes'),
    )
    expect(stdout).toContain('Rename `old.json` to `new.json`.')
    expect(stdout).toContain('Faster gate.')
    expect(stdout).toContain('Patch note.')
    expect(stdout).not.toContain('First release.')
    expect(stdout).not.toContain('not shipped yet')
  })

  it('announces an upgrade once, then records the installed version', () => {
    const fixture = createUpgradeFixture({ installed: '0.2.0', stamp: STAMP })
    fixture.run()
    expect(fixture.stamp()).toEqual({ '@syntopica/demo': '0.2.0' })
    expect(fixture.run().stdout).toBe('')
  })

  it('records the versions silently of a project with no stamp', () => {
    const fixture = createUpgradeFixture({ installed: '0.2.0' })
    expect(fixture.run().stdout).toContain('recording the installed versions')
    expect(fixture.stamp()).toEqual({ '@syntopica/demo': '0.2.0' })
  })

  it('does not write under CI or with --no-write', () => {
    const ci = createUpgradeFixture({ installed: '0.2.0', stamp: STAMP })
    ci.run([], { CI: 'true' })
    expect(ci.stamp()).toEqual(STAMP)
    const dry = createUpgradeFixture({ installed: '0.2.0', stamp: STAMP })
    dry.run(['--no-write'])
    expect(dry.stamp()).toEqual(STAMP)
  })

  it('points at the repository when the package ships no changelog', () => {
    const fixture = createUpgradeFixture({
      installed: '0.2.0',
      stamp: STAMP,
      changelog: null,
    })
    expect(fixture.run().stdout).toContain('no changelog entries shipped')
  })

  it('says nothing about a downgrade or an unchanged version', () => {
    const fixture = createUpgradeFixture({
      installed: '0.1.0',
      stamp: { '@syntopica/demo': '0.2.0' },
    })
    expect(fixture.run().stdout).toBe('')
  })

  it('never prints raw stamp text', () => {
    const fixture = createUpgradeFixture({
      installed: '0.2.0',
      stamp: { '@syntopica/demo': '0.1.0\u001b]0;pwned\u0007' },
    })
    const { stdout } = fixture.run(['--no-write'])
    expect(stdout).not.toContain('\u001b')
    expect(stdout).toContain('0.1.0 -> 0.2.0')
  })

  it('refuses a symlinked stamp and leaves its target untouched', () => {
    const fixture = createUpgradeFixture({ installed: '0.2.0', stamp: STAMP })
    const stamp = join(fixture.root, '.baseline-versions.json')
    const target = join(fixture.root, 'target.json')
    renameSync(stamp, target)
    symlinkSync(target, stamp)
    fixture.run()
    expect(readFileSync(target, 'utf8')).toBe(JSON.stringify(STAMP))
    expect(lstatSync(stamp).isSymbolicLink()).toBe(true)
  })

  it('keeps stamp entries written by other ecosystems', () => {
    const fixture = createUpgradeFixture({
      installed: '0.2.0',
      stamp: { ...STAMP, 'syntopica-codeality-py': '0.2.6' },
    })
    fixture.run()
    expect(fixture.stamp()['syntopica-codeality-py']).toBe('0.2.6')
  })

  it.each([
    ['merge conflict markers', '<<<<<<< HEAD\n{}\n=======\n{}\n>>>>>>> x\n'],
    ['an empty file', ''],
    ['an array', '[]'],
  ])('keeps a stamp holding %s and names it', (_case, content) => {
    const fixture = createUpgradeFixture({ installed: '0.2.0', stamp: STAMP })
    const stamp = join(fixture.root, '.baseline-versions.json')
    writeFileSync(stamp, content)
    const { status, stderr } = fixture.run()
    expect(status).toBe(0)
    expect(stderr).toContain('cannot read .baseline-versions.json')
    expect(readFileSync(stamp, 'utf8')).toBe(content)
  })
})
