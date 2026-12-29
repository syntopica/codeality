import { join, resolve } from 'node:path'

import { planLibrary } from '../../install/planLibrary.mjs'
import { applicableRecords } from '../../migrations/applicableRecords.mjs'
import { rangeAdmits } from '../../npm/rangeAdmits.mjs'
import { readCatalogs } from '../../npm/readCatalogs.mjs'
import { readImporters } from '../../npm/readImporters.mjs'
import { readInstalledVersion } from '../../npm/readInstalledVersion.mjs'
import { readMinimumReleaseAge } from '../../npm/readMinimumReleaseAge.mjs'
import { readPnpmLock } from '../../npm/readPnpmLock.mjs'
import { resolveCatalogSpecifiers } from '../../npm/resolveCatalogSpecifiers.mjs'
import { compareSemver } from '../../versions/compareSemver.mjs'

/**
 * Each baseline package the project declares, in the importer that declares
 * it, against its lock, its installed copy and the registry: `lock-behind`
 * when the range admits the latest release but the lock resolves older,
 * `installed-differs` when node_modules is not what the lock says,
 * `pin-behind` when an exact or tilde pin excludes a compatible release,
 * `major-available` (info) when the latest is outside the range - blocked
 * until a migration record released outside the range covers it - and an
 * `unknown` freshness when the registry could not answer. Missing packages
 * and ranges below the catalog floor stay with `npm:packages` and
 * `npm:version-ranges`, so nothing is reported twice.
 */
export const librariesCheck = {
  id: 'npm:libraries',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'Baseline packages are locked and installed at the newest release their declared range admits and minimumReleaseAge lets in; a newer release outside the range is reported, never applied.',
  applies: (ctx) => ctx.project.adopted,
  plan: planLibrary,
  async inspect(ctx) {
    const root = ctx.project.abs
    const names = [
      ...Object.keys(ctx.catalogs.npm),
      ...Object.keys(ctx.catalogs['npm-optional']),
    ]
    const importers = await readImporters(root)
    const lock = await readPnpmLock(root)
    const minimumAge = await readMinimumReleaseAge(root)
    const catalogs = await readCatalogs(root)
    const findings = []
    const finding = (name, manifest, extra) =>
      findings.push({
        id: 'npm:libraries',
        subject: name,
        evidence: [{ path: manifest, line: null }],
        ...extra,
      })

    for (const importer of importers) {
      const manifest = join(importer.path, 'package.json')
      const { deps, catalogued } = resolveCatalogSpecifiers(
        importer.deps,
        catalogs,
      )
      for (const name of names) {
        const specifier = deps[name]
        if (specifier == null) continue
        const locked = lock?.importers[importer.path]?.[name]?.version ?? null
        const installed = await readInstalledVersion(
          resolve(root, importer.path),
          name,
        )
        if (locked && installed && /^\d/.test(locked) && installed !== locked) {
          finding(name, manifest, {
            level: 'warn',
            data: { state: 'installed-differs', importer: importer.path },
            actual: `installed-differs: node_modules has ${installed}, the lock ${locked}`,
            expected: locked,
            detail:
              'Run the package manager install so node_modules matches the lock.',
          })
        }
        if (rangeAdmits(specifier, '0.0.0') === null) continue
        const latest = await ctx.lookup('npm', name, minimumAge)
        if (latest.status !== 'ok') {
          finding(name, manifest, {
            level: 'warn',
            status: 'unknown',
            actual: `freshness unknown: ${latest.reason}`,
            expected: latest.version,
          })
          continue
        }
        // The file that holds the range, where a person widens it.
        const declaring = catalogued[name] ? catalogs.path : manifest
        const admits = rangeAdmits(specifier, latest.version)
        const floor = specifier.replace(/^[\^~>=v]+/, '')
        if (admits && locked && /^\d/.test(locked)) {
          if (compareSemver(locked, latest.version) < 0) {
            finding(name, manifest, {
              level: 'warn',
              data: { state: 'lock-behind', importer: importer.path },
              actual: `lock-behind: ${manifest} locks ${locked}, ${specifier} admits ${latest.version}`,
              expected: latest.version,
              detail: `pnpm update ${name}${importer.path === '.' ? '' : ` --filter ./${importer.path}`}`,
            })
          }
        } else if (
          admits === false &&
          compareSemver(latest.version, floor) > 0
        ) {
          // An exact or tilde pin can exclude a release that is compatible
          // under caret rules; that is a pin left behind, not a major.
          if (rangeAdmits(`^${floor}`, latest.version)) {
            finding(name, declaring, {
              level: 'warn',
              data: { state: 'pin-behind', importer: importer.path },
              actual: `pin-behind: ${specifier} excludes ${latest.version}, a compatible release`,
              expected: latest.version,
              detail: `Widen the pin or bump it to ${latest.version} in ${declaring}.`,
            })
            continue
          }
          const crossing = applicableRecords(ctx.catalogs.migrations ?? [], {
            package: name,
            from: floor,
            to: latest.version,
          }).filter(
            (record) => rangeAdmits(specifier, record.version) === false,
          )
          finding(name, declaring, {
            level: 'info',
            data: { state: 'major-available', importer: importer.path },
            actual: `major-available: ${latest.version} is outside ${specifier}; ${
              crossing.length
                ? `migration records: ${crossing.map((record) => record.id).join(', ')}`
                : 'blocked: no migration record covers it'
            }`,
            expected: latest.version,
            detail: `A release outside the declared range may need migration steps; widen the range in ${declaring} by hand after reading its changelog.`,
          })
        }
      }
    }

    const declared = Object.assign(
      Object.create(null),
      ...importers.map((i) => i.deps),
    )
    const runner = ['vitest', 'jest'].find((name) => declared[name] != null)
    if (runner && declared['@syntopica/test-quality'] == null) {
      finding('@syntopica/test-quality', 'package.json', {
        level: 'warn',
        data: { state: 'optional-missing', importer: '.' },
        actual: `optional-missing: ${runner} is declared, @syntopica/test-quality is not`,
        expected: ctx.catalogs['npm-optional']['@syntopica/test-quality'],
        detail: `pnpm add -D @syntopica/test-quality@${ctx.catalogs['npm-optional']['@syntopica/test-quality']}, then run codeality-test check in CI.`,
      })
    }
    return findings
  },
}
