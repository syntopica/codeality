import { access, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { projectSteps } from '../ci/projectSteps.mjs'
import { applicableRecords } from '../migrations/applicableRecords.mjs'
import { evaluatePredicate } from '../migrations/evaluatePredicate.mjs'
import { readPnpmLock } from '../npm/readPnpmLock.mjs'
import { readResolvedVersion } from '../npm/readResolvedVersion.mjs'

/**
 * Every migration record released between the version stamped in
 * `.baseline-versions.json` (0.0.0 without one) and the installed version,
 * evaluated on each run: a record that applies and is not verified stays an
 * error until its verify predicate holds or a waiver for `migration:<id>`
 * is the manual receipt. The stamp says which notes were shown, never that
 * the work was done. A record whose predicate cannot be evaluated is
 * `unknown`. Without node_modules the locked version stands in for the
 * installed one; a declared package neither installed nor locked is
 * `unknown`.
 */
export const migrationsCheck = {
  id: 'migration',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'Every Action required migration between the stamped and the installed version of a baseline package is done (its verify predicate holds) or waived.',
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    if (ctx.npmError) throw ctx.npmError
    const root = ctx.project.abs
    let stamp = {}
    try {
      const path = resolve(root, '.baseline-versions.json')
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- the project's own stamp file
      stamp = JSON.parse(await readFile(path, 'utf8'))
    } catch {
      /* never stamped: every record from 0.0.0 */
    }
    const { dependencies = {}, devDependencies = {} } = ctx.npm.manifest ?? {}
    const steps = ctx.ci ? projectSteps(ctx) : []
    const lock = await readPnpmLock(root)
    const declared = { ...devDependencies, ...dependencies }
    const facts = {
      declared,
      installedVersion: (name) => readResolvedVersion(root, name, lock),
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
    const records = ctx.catalogs.migrations ?? []
    const findings = []
    for (const name of new Set(records.map((record) => record.package))) {
      const installed = await readResolvedVersion(root, name, lock)
      if (!installed) {
        if (Object.hasOwn(declared, name)) {
          findings.push({
            id: 'migration',
            subject: name,
            level: 'warn',
            status: 'unknown',
            actual: `${name} is declared but neither installed nor locked`,
            expected: 'an installed or locked version to compare',
            evidence: [{ path: 'package.json', line: null }],
            detail: 'Run the package manager install.',
          })
        }
        continue
      }
      const from = stamp[name] ?? '0.0.0'
      for (const record of applicableRecords(records, {
        package: name,
        from,
        to: installed,
      })) {
        let open
        try {
          open =
            (await evaluatePredicate(record.applies, facts)) &&
            !(await evaluatePredicate(record.verify, facts))
        } catch (error) {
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
        findings.push({
          id: 'migration',
          subject: record.id,
          level: 'error',
          actual: `${name} ${record.version} migration not done (installed ${installed}, stamped ${from})`,
          expected: record.summary,
          evidence: [{ path: 'package.json', line: null }],
          detail: record.manual ?? null,
        })
      }
    }
    return findings
  },
}
