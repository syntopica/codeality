import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Test helper: the pnpm lock a consumer fixture would have, written from its
// package.json. Each dependency resolves to `versions[name]`, or to the
// floor of its range.
export async function writeFixtureLock(root, versions = {}) {
  const manifest = JSON.parse(
    await readFile(join(root, 'package.json'), 'utf8'),
  )
  const lines = ["lockfileVersion: '9.0'", '', 'importers:', '', '  .:']
  for (const field of ['dependencies', 'devDependencies']) {
    const entries = Object.entries(manifest[field] ?? {})
    if (!entries.length) continue
    lines.push(`    ${field}:`)
    for (const [name, range] of entries.sort(([a], [b]) => (a < b ? -1 : 1))) {
      lines.push(
        `      '${name}':`,
        `        specifier: ${range}`,
        `        version: ${versions[name] ?? range.replace(/^.*[\^~@]/, '')}`,
      )
    }
  }
  await writeFile(join(root, 'pnpm-lock.yaml'), `${lines.join('\n')}\n`)
}
