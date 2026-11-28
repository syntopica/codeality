import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const SCOPE = '@syntopica'
// The one package of this repository published outside the scope.
const UNSCOPED = ['eslint-plugin-code-policy']

async function readPackage(directory) {
  try {
    const manifest = JSON.parse(
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await readFile(join(directory, 'package.json'), 'utf8'),
    )
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The directory is a node_modules entry of the project being checked.
    const changelog = await readFile(
      join(directory, 'CHANGELOG.md'),
      'utf8',
    ).catch(() => null)
    return {
      name: manifest.name,
      version: manifest.version,
      changelog,
      directory: manifest.repository?.directory,
    }
  } catch {
    return null
  }
}

// The packages of this repository installed directly in `root`'s node_modules,
// with their version and the CHANGELOG.md they ship, when they ship one.
export async function readInstalledPackages(root) {
  const modules = join(root, 'node_modules')
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- The root is the project directory the invoking CLI names.
  const scoped = await readdir(join(modules, SCOPE)).catch(() => [])
  const directories = [
    ...scoped.map((name) => join(modules, SCOPE, name)),
    ...UNSCOPED.map((name) => join(modules, name)),
  ]
  const packages = await Promise.all(directories.map(readPackage))
  return packages.filter((entry) => entry?.name && entry.version)
}
