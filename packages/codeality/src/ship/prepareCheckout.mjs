import { access, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { runGit } from '../git/runGit.mjs'
import { detectPackageManager } from '../npm/detectPackageManager.mjs'
import { installCommand } from './installCommand.mjs'
import { ownHooksEnv } from './ownHooksEnv.mjs'
import { runStep } from './runStep.mjs'

/**
 * Makes `tree` a clean checkout of `commit` with its dependencies installed,
 * reusing what a killed run left there. The push leaves from it, so
 * uncommitted edits in the working checkout never reach the pre-push hook.
 */
export async function prepareCheckout({ root, tree, commit, env }) {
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
    // --force: a killed run may have left the record without the folder.
    await runGit(
      ['worktree', 'add', '-q', '--force', '--detach', tree, commit],
      { cwd: root },
    )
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
}
