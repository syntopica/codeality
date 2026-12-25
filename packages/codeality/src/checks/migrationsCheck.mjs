import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { prePushSteps } from '../ci/prePushSteps.mjs'
import { projectSteps } from '../ci/projectSteps.mjs'
import { applicableRecords } from '../migrations/applicableRecords.mjs'
import { recordIsOpen } from '../migrations/recordIsOpen.mjs'
import { readImporters } from '../npm/readImporters.mjs'
import { readPnpmLock } from '../npm/readPnpmLock.mjs'
import { readResolvedVersion } from '../npm/readResolvedVersion.mjs'

/**
 * Every migration record up to the installed version, evaluated on each run
 * against each manifest that declares the package, root or workspace member: a
 * record that applies and is not verified stays an error until its verify
 * predicate holds or a waiver for `migration:<id>` is the manual receipt. What
 * the pre-push hook runs counts too: the step was done, wherever it runs. The
 * stamp in `.baseline-versions.json` is not read: it says which notes were
 * shown, never that the work was done. A record whose predicate cannot be
 * evaluated is `unknown`. Without node_modules the locked version stands in for
 * the installed one; a declared package neither installed nor locked is
 * `unknown`.
 */
export const migrationsCheck = {
  id: 'migration',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'Every Action required migration up to the installed version of a baseline package is done (its verify predicate holds) or waived.',
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    if (ctx.npmError) throw ctx.npmError
    const root = ctx.project.abs
    const steps = ctx.ci ? projectSteps(ctx) : []
    if (ctx.npm) steps.push(...(await prePushSteps(ctx)))
    const lock = await readPnpmLock(root)
    const shared = {
      async fileExists(path) {
        try {
          await access(resolve(root, path))
          return true
        } catch {
          return false
        }
      },
      scriptText: steps.map((step) => step.text).join('\n'),
      receipts: new Set(
        (ctx.waivers ?? [])
          .map((waiver) =>
            waiver.id === 'migration'
              ? waiver.subject
              : /^migration:(.+)$/.exec(waiver.id)?.[1],
          )
          .filter(Boolean),
      ),
    }
    const importers = (await readImporters(root)).map(({ path, manifest }) => ({
      manifest: path === '.' ? 'package.json' : `${path}/package.json`,
      declared: { ...manifest.devDependencies, ...manifest.dependencies },
      installedVersion: (name) => readResolvedVersion(root, name, lock, path),
    }))
    const records = ctx.catalogs.migrations ?? []
    const findings = []
    for (const name of new Set(records.map((record) => record.package))) {
      const declaring = importers.filter(({ declared }) =>
        Object.hasOwn(declared, name),
      )
      const users = []
      for (const importer of declaring.length
        ? declaring
        : importers.slice(0, 1)) {
        const installed = await importer.installedVersion(name)
        if (installed) users.push({ ...importer, installed })
      }
      if (!users.length && declaring.length) {
        findings.push({
          id: 'migration',
          subject: name,
          level: 'warn',
          status: 'unknown',
          actual: `${name} is declared but neither installed nor locked`,
          expected: 'an installed or locked version to compare',
          evidence: [{ path: declaring[0].manifest, line: null }],
          detail: 'Run the package manager install.',
        })
      }
      const reported = new Set()
      for (const { manifest, declared, installedVersion, installed } of users) {
        for (const record of applicableRecords(records, {
          package: name,
          from: '0.0.0',
          to: installed,
        })) {
          // Members on the same release would repeat the same work.
          if (reported.has(record.id)) continue
          let open
          try {
            open = await recordIsOpen(record, {
              ...shared,
              declared,
              installedVersion,
            })
          } catch (error) {
            reported.add(record.id)
            findings.push({
              id: 'migration',
              subject: record.id,
              level: 'warn',
              status: 'unknown',
              actual: `cannot evaluate: ${error.message}`,
              expected: record.summary,
            })
            continue
          }
          if (!open) continue
          reported.add(record.id)
          findings.push({
            id: 'migration',
            subject: record.id,
            level: 'error',
            actual: `${name} ${record.version} migration not done (installed ${installed})`,
            expected: record.summary,
            evidence: [{ path: manifest, line: null }],
            detail: record.manual ?? null,
          })
        }
      }
    }
    return findings
  },
}
