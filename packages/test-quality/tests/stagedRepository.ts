import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { env } from 'node:process'

import { repositoryDiscoveryEnv } from '@/tools/repositoryDiscoveryEnv.js'

/** A temporary git repository with `files` committed, free of the caller's hooks and signing. */
export const stagedRepository = (files: Record<string, string>) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'staged-repository-')))
  const git = (...args: string[]): string =>
    execFileSync('git', args, {
      cwd: root,
      env: repositoryDiscoveryEnv(env),
      encoding: 'utf8',
      // A hook's output reaches stderr; it belongs to the test, not the terminal.
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  const write = (path: string, text: string): void => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  git('init', '-q')
  for (const [key, value] of [
    ['user.email', 't@t'],
    ['user.name', 't'],
    ['commit.gpgsign', 'false'],
    ['core.hooksPath', join(root, '.git', 'hooks')],
  ] as const)
    git('config', key, value)
  for (const [path, text] of Object.entries(files)) write(path, text)
  if (Object.keys(files).length > 0) {
    git('add', '-A')
    git('commit', '-qm', 'init')
  }
  return {
    root,
    git,
    write,
    remove: () => {
      rmSync(root, { recursive: true, force: true })
    },
  }
}
