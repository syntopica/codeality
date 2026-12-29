import { runGit } from '../git/runGit.mjs'
import { isAncestor } from './isAncestor.mjs'
import { retryBrokenPipe } from './retryBrokenPipe.mjs'
import { runStep } from './runStep.mjs'
import { writePushHook } from './writePushHook.mjs'

/**
 * Pushes `commit` to `branch` from the clean checkout, running its pre-push
 * hook, and checks that origin has it. SSH keepalives are on: a server drops
 * a connection left idle while a long hook runs, and a push it dropped is
 * tried once more.
 */
export async function pushCommit({ root, tree, commit, branch, env, say }) {
  const configured = await runGit(['config', '--get', 'core.sshCommand'], {
    cwd: root,
  }).then(
    ({ stdout }) => stdout.trim(),
    () => '',
  )
  const ssh = env.GIT_SSH_COMMAND || configured || 'ssh'
  const hooks = `core.hooksPath=${await writePushHook({ root, tree })}`
  const push = () =>
    runStep(
      'git',
      ['-c', hooks, 'push', 'origin', `${commit}:refs/heads/${branch}`],
      {
        cwd: tree,
        env: { ...env, GIT_SSH_COMMAND: `${ssh} -o ServerAliveInterval=30` },
      },
    )
  const landed = async () => {
    await runGit(['fetch', '-q', 'origin', branch], { cwd: root })
    return isAncestor(root, commit, `origin/${branch}`)
  }
  await retryBrokenPipe({ push, landed, say })
  if (!(await landed())) {
    throw new Error(`the push did not move origin/${branch}`)
  }
}
