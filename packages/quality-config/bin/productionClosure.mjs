import { readFile, realpath } from 'node:fs/promises'
import { join, sep } from 'node:path'
import { declaredLicense } from './declaredLicense.mjs'
import { findInstalledPackage } from './findInstalledPackage.mjs'

const INSTALLED = `${sep}node_modules${sep}`

/**
 * Every package a project ships: its `dependencies` and installed
 * `optionalDependencies`, and theirs. Keyed by directory, so two installed
 * versions of one name are two packages. An optional package absent on this
 * platform is skipped; any other one that does not resolve is `missing`.
 */
export async function productionClosure(root) {
  const packages = []
  const missing = []
  const seen = new Set()
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  const pending = [{ dir: await realpath(root), via: '' }]
  for (const { dir, via } of pending) {
    if (seen.has(dir)) continue
    seen.add(dir)
    const manifest = JSON.parse(
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await readFile(join(dir, 'package.json'), 'utf8'),
    )
    if (via) {
      packages.push({
        name: manifest.name,
        license: declaredLicense(manifest),
        via,
        // A private package outside node_modules is the repository's own code.
        own: manifest.private === true && !dir.includes(INSTALLED),
      })
    }
    const optional = manifest.optionalDependencies ?? {}
    for (const name of Object.keys({ ...manifest.dependencies, ...optional })) {
      const path = via ? `${via} > ${name}` : name
      const target = await findInstalledPackage(dir, name)
      if (target) pending.push({ dir: target, via: path })
      else if (!Object.hasOwn(optional, name)) missing.push({ name, via: path })
    }
  }
  return { packages, missing }
}
