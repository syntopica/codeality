import { readFile } from 'node:fs/promises'

const REFERENCES = {
  ruff: 'ruff.toml',
  golangci: 'golangci.yml',
  clippy: 'clippy.toml',
  'workspace-lints': 'workspace-lints.toml',
  swiftlint: 'swiftlint.yml',
  jscpd: 'jscpd.json',
  oxlint: 'oxlintrc.json',
  tsconfig: 'tsconfig-base.json',
}

/**
 * The text of a configuration the baseline ships, as copied by
 * `scripts/sync-config-references.mjs`: what a project's own is compared with.
 */
export async function readReference(name) {
  if (!Object.hasOwn(REFERENCES, name)) {
    throw new Error(`readReference: unknown reference ${name}`)
  }
  const url = new URL(
    `../../catalog/references/${REFERENCES[name]}`,
    import.meta.url,
  )
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- one of the fixed names above
  return readFile(url, 'utf8')
}
