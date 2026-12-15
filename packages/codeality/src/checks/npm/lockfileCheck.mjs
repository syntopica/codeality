import { access } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { planLockfile } from '../../install/planLockfile.mjs'

import { runGit } from '../../git/runGit.mjs'
import { detectPackageManager } from '../../npm/detectPackageManager.mjs'
import { readImporters } from '../../npm/readImporters.mjs'
import { readPnpmLock } from '../../npm/readPnpmLock.mjs'

/**
 * The lockfile exists, git tracks it, it belongs to the manager the project
 * declares (lockfiles of two managers with no packageManager are ambiguous),
 * and - for pnpm - every importer's manifest ranges are the
 * specifiers the lock was resolved from, so a frozen install would not fail.
 * npm, yarn and bun locks are not compared statically yet: their drift is
 * reported as unknown, never as a pass.
 */
export const lockfileCheck = {
  id: 'npm:lockfile',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'The lockfile exists, is tracked by git, matches the declared package manager, and (pnpm) records the specifiers the manifests declare.',
  applies: (ctx) => ctx.project.adopted,
  plan: planLockfile,
  async inspect(ctx) {
    const root = ctx.project.abs
    const manager = await detectPackageManager(root)
    const lockName = {
      pnpm: 'pnpm-lock.yaml',
      npm: 'package-lock.json',
      yarn: 'yarn.lock',
      bun: 'bun.lock',
    }
    const finding = (subject, extra) => ({
      id: 'npm:lockfile',
      subject,
      level: 'error',
      ...extra,
    })
    if (manager.conflicting.length && manager.source === 'packageManager') {
      return [
        finding('manager-mismatch', {
          actual: `packageManager is ${manager.name}, but ${manager.conflicting.join(', ')} is present`,
          expected: `only ${lockName[manager.name]}`,
          evidence: manager.conflicting.map((path) => ({ path, line: null })),
          detail:
            'Delete the other manager’s lockfile, or change packageManager.',
        }),
      ]
    }
    // Without packageManager the first lockfile found was only a guess.
    if (manager.conflicting.length) {
      const guessed = lockName[manager.name]
      return [
        finding('manager-ambiguous', {
          actual: `${[guessed, ...manager.conflicting].join(' and ')} are present and package.json declares no packageManager`,
          expected: 'one lockfile and a packageManager field',
          evidence: [guessed, ...manager.conflicting].map((path) => ({
            path,
            line: null,
          })),
          detail:
            'Set packageManager in package.json and delete the other manager’s lockfile.',
        }),
      ]
    }
    let lockfile = manager.name ? lockName[manager.name] : null
    if (manager.name === 'bun') {
      try {
        await access(resolve(root, 'bun.lock'))
      } catch {
        lockfile = 'bun.lockb'
      }
    }
    if (manager.name === 'npm') {
      try {
        await access(resolve(root, 'package-lock.json'))
      } catch {
        lockfile = 'npm-shrinkwrap.json'
      }
    }
    try {
      if (!lockfile) throw new Error('no lockfile')
      await access(resolve(root, lockfile))
    } catch {
      return [
        finding('missing', {
          actual: `no lockfile${manager.name ? ` (${lockName[manager.name]})` : ''}`,
          detail:
            'Run the package manager install and commit the lockfile, so CI installs what was tested.',
        }),
      ]
    }
    try {
      await runGit(['ls-files', '--error-unmatch', lockfile], { cwd: root })
    } catch {
      return [
        finding('untracked', {
          actual: `${lockfile} is not tracked by git`,
          evidence: [{ path: lockfile, line: null }],
          detail: `git add ${lockfile}`,
        }),
      ]
    }
    if (manager.name !== 'pnpm') {
      return [
        finding('specifier-drift', {
          level: 'warn',
          status: 'unknown',
          actual: `${lockfile} is not compared with the manifests statically yet`,
        }),
      ]
    }
    const lock = await readPnpmLock(root)
    const drift = []
    for (const importer of await readImporters(root)) {
      const locked = lock.importers[importer.path]
      if (!locked && importer.path !== '.') continue
      const differences = Object.entries(importer.deps)
        .filter(([name, range]) => {
          const specifier = locked?.[name]?.specifier
          // An override of a direct dependency makes pnpm record the
          // override's value as its specifier.
          return (
            specifier !== range &&
            !(lock.overrides[name] ?? []).includes(specifier)
          )
        })
        .map(([name, range]) =>
          locked?.[name]
            ? `${name} ${range} (lock has ${locked[name].specifier})`
            : `${name} ${range} (not in the lock)`,
        )
      if (differences.length) {
        drift.push(
          `${join(importer.path, 'package.json')}: ${differences.join(', ')}`,
        )
      }
    }
    return drift.length
      ? [
          finding('specifier-drift', {
            actual: drift.join('; '),
            evidence: [{ path: lockfile, line: null }],
            detail:
              'pnpm install --frozen-lockfile would fail. Run pnpm install and commit the lock.',
          }),
        ]
      : []
  },
}
