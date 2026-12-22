import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import {
  mkdtemp,
  readdir,
  readFile,
  realpath,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { gitRepo } from '../gitRepo.mjs'

// Test fixture: a repository with a bare `origin` whose pre-push hook logs
// each push. `live` prints the commit origin holds, as an instant deploy.
export async function shipFixture() {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-ship-')))
  const root = await gitRepo(join(base, 'repo'), { 'a.txt': 'a\n' })
  const origin = join(base, 'origin.git')
  const pushes = join(base, 'pushes.log')
  const git = (...args) =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin])
  git('remote', 'add', 'origin', origin)
  git('push', '-q', 'origin', 'main')
  const hook = (text) =>
    writeFile(join(root, '.git/hooks/pre-push'), `#!/bin/sh\n${text}\n`, {
      mode: 0o755,
    })
  await hook(
    `sleep 0.3; git status --porcelain >> ${pushes}; echo "push $PWD" >> ${pushes}`,
  )
  return {
    root,
    git,
    hook,
    live: `git --git-dir=${origin} rev-parse main`,
    remote: () => git('ls-remote', 'origin', 'refs/heads/main').split('\t')[0],
    checkouts: () => readdir(join(base, 'cache/codeality/ship')),
    pushes: async () => (await readFile(pushes, 'utf8').catch(() => '')).trim(),
    async commit(name, text = name) {
      await writeFile(join(root, name), text)
      git('add', name)
      git('commit', '-q', '-m', name)
      return git('rev-parse', 'HEAD')
    },
    async ship(...args) {
      const bin = fileURLToPath(
        new URL('../../bin/codeality.mjs', import.meta.url),
      )
      const child = spawn(process.execPath, [bin, 'ship', ...args], {
        cwd: root,
        env: {
          ...process.env,
          XDG_CACHE_HOME: join(base, 'cache'),
          CODEALITY_SHIP_POLL: '0.1',
          CODEALITY_SHIP_PREVIOUS_WAIT: '0.2',
          CODEALITY_SHIP_DEPLOY_WAIT: '0.5',
        },
      })
      let text = ''
      child.stderr.on('data', (chunk) => (text += chunk))
      const [code] = await once(child, 'close')
      return { code, text }
    },
  }
}
