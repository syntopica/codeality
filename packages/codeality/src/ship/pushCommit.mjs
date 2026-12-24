import { runGit } from '../git/runGit.mjs'
import { isAncestor } from './isAncestor.mjs'
import { runStep } from './runStep.mjs'
import { writePushHook } from './writePushHook.mjs'

/**
 * Pushes `commit` to `branch` from the clean checkout, running its pre-push
 * hook, and checks that origin has it. SSH keepalives are on: a server drops
 * a connection left idle while a long hook runs.
 */
export async function pushCommit({ root, tree, commit, branch, env }) {
  const configured = await runGit(['config', '--get', 'core.sshCommand'], {
    cwd: root,
  }).then(
    ({ stdout }) => stdout.trim(),
    () => '',
  )
  const ssh = env.GIT_SSH_COMMAND || configured || 'ssh'
  const hooks = `core.hooksPath=${await writePushHook({ root, tree })}`
  await runStep(
    'git',
    ['-c', hooks, 'push', 'origin', `${commit}:refs/heads/${branch}`],
    {
      cwd: tree,
      env: { ...env, GIT_SSH_COMMAND: `${ssh} -o ServerAliveInterval=30` },
    },
  )
  await runGit(['fetch', '-q', 'origin', branch], { cwd: root })
  if (!(await isAncestor(root, commit, `origin/${branch}`))) {
    throw new Error(`the push did not move origin/${branch}`)
  }
}
