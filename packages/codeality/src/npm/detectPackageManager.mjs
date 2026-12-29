import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { readManifest } from '../scaffold/readManifest.mjs'

/**
 * The package manager a project uses: the `packageManager` field when set,
 * otherwise the lockfile present. `conflicting` lists the lockfiles of any
 * other manager found beside it, and `version` is the one the field declares.
 */
export async function detectPackageManager(root) {
  const lockfiles = {
    pnpm: ['pnpm-lock.yaml'],
    npm: ['package-lock.json', 'npm-shrinkwrap.json'],
    yarn: ['yarn.lock'],
    bun: ['bun.lock', 'bun.lockb'],
  }
  const present = []
  for (const [manager, files] of Object.entries(lockfiles)) {
    for (const file of files) {
      try {
        await access(resolve(root, file))
        present.push({ manager, file })
      } catch {
        /* absent */
      }
    }
  }
  let declared = null
  let version
  try {
    ;[, declared = null, version] =
      /^(pnpm|npm|yarn|bun)@([^+]*)/.exec(
        (await readManifest(root)).packageManager ?? '',
      ) ?? []
  } catch {
    /* no readable manifest */
  }
  const name = declared ?? present[0]?.manager ?? null
  return {
    name,
    source: declared ? 'packageManager' : 'lockfile',
    ...(version && { version }),
    conflicting: present
      .filter((entry) => entry.manager !== name)
      .map((entry) => entry.file),
  }
}
