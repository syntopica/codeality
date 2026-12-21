import { createHash } from 'node:crypto'
import { access, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'

import { runGit } from '../git/runGit.mjs'
import { detectPackageManager } from '../npm/detectPackageManager.mjs'
import { installCommand } from './installCommand.mjs'
import { ownHooksEnv } from './ownHooksEnv.mjs'
import { runStep } from './runStep.mjs'

/**
 * A clean checkout of `commit` with its dependencies installed, reused by
 * every later run. The push leaves from it, so uncommitted edits in the
 * working checkout never reach the pre-push hook. It lives in the user's
 * cache: inside the repository, its own linters and tests would scan it.
 */
export async function prepareCheckout({ root, commonDir, commit, env }) {
  const name = basename(dirname(commonDir))
  const id = createHash('sha256').update(commonDir).digest('hex').slice(0, 8)
  const cache = env.XDG_CACHE_HOME || join(env.HOME || homedir(), '.cache')
  const tree = join(cache, 'codeality', 'ship', `${name}-${id}`)
  await runGit(['worktree', 'prune'], { cwd: root })
  const exists = await access(join(tree, '.git')).then(
    () => true,
    () => false,
  )
  if (exists) {
    await runGit(['checkout', '-q', '--force', '--detach', commit], {
      cwd: tree,
    })
  } else {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the user's cache directory
    await mkdir(dirname(tree), { recursive: true })
    await runGit(['worktree', 'add', '-q', '--detach', tree, commit], {
      cwd: root,
    })
  }
  const install = installCommand((await detectPackageManager(tree)).name)
  if (install) {
    const [command, ...args] = install
    const hooks = `${tree}.hooks`
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the user's cache directory
    await mkdir(hooks, { recursive: true })
    await runStep(command, args, {
      cwd: tree,
      env: ownHooksEnv({ ...env, CI: 'true' }, hooks),
    })
  }
  return tree
}
