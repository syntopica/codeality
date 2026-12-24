import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

/**
 * The version of a crate `cargo install` put on this machine, from the record
 * cargo keeps in its home, or null when that record does not name it.
 */
export async function readInstalledCrate(name) {
  const home = process.env.CARGO_HOME ?? join(homedir(), '.cargo')
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a fixed name in cargo's home
    const text = await readFile(join(home, '.crates2.json'), 'utf8')
    const record = Object.keys(JSON.parse(text).installs ?? {}).find((key) =>
      key.startsWith(`${name} `),
    )
    return record?.split(' ')[1] ?? null
  } catch {
    return null
  }
}
