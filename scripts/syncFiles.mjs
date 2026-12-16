/* eslint-disable security/detect-non-literal-fs-filename -- paths inside the directory the calling sync script owns */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { argv, exit } from 'node:process'

/**
 * Makes `to` hold exactly `wanted` (relative path -> text): the copies a
 * published package needs of files whose source is elsewhere in this
 * repository. With `--check` it writes nothing and exits 1 when any copy is
 * stale. `name` is the pnpm script that regenerates them.
 */
export async function syncFiles({ name, to, wanted }) {
  const stale = []
  for (const [path, text] of wanted) {
    const current = await readFile(resolve(to, path), 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return null
      throw error
    })
    if (current !== text) stale.push(path)
  }
  const entries = await readdir(to, {
    recursive: true,
    withFileTypes: true,
  }).catch(() => [])
  const extra = entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      resolve(entry.parentPath, entry.name)
        .slice(to.length + 1)
        .replaceAll('\\', '/'),
    )
    .filter((path) => !wanted.has(path))

  if (argv.includes('--check')) {
    for (const path of [...stale, ...extra]) {
      console.error(`${name}: ${path} is stale`)
    }
    if (stale.length + extra.length) {
      console.error(`Run \`pnpm ${name}\` and commit the result.`)
      exit(1)
    }
    console.log(`${name}: every copy is current.`)
    return
  }
  for (const path of stale) {
    await mkdir(dirname(resolve(to, path)), { recursive: true })
    await writeFile(resolve(to, path), wanted.get(path))
    console.log(`${name}: wrote ${path}`)
  }
  for (const path of extra) {
    await rm(resolve(to, path))
    console.log(`${name}: removed ${path}`)
  }
  console.log(`${name}: done.`)
}
