import { runGit } from '../git/runGit.mjs'
import { checkoutPath } from './checkoutPath.mjs'
import { isAncestor } from './isAncestor.mjs'
import { prepareCheckout } from './prepareCheckout.mjs'
import { publishBranch } from './publishBranch.mjs'
import { pushCommit } from './pushCommit.mjs'
import { removeCheckout } from './removeCheckout.mjs'
import { waitLive } from './waitLive.mjs'

/**
 * Publishes everything committed at HEAD in one push and, with a `live`
 * command, waits until production runs it. A HEAD that origin already has is
 * only confirmed. Call it holding the publish lock. Throws when anything is
 * not published or not live.
 */
export async function publishPending({ root, commonDir, live, env, say }) {
  const poll = Number(env.CODEALITY_SHIP_POLL ?? 10)
  const previousWait = Number(env.CODEALITY_SHIP_PREVIOUS_WAIT ?? 240)
  const deployWait = Number(env.CODEALITY_SHIP_DEPLOY_WAIT ?? 900)
  const git = async (...args) =>
    (await runGit(args, { cwd: root })).stdout.trim()

  const branch = await publishBranch(root)
  await git('fetch', '-q', 'origin', branch)
  const commit = await git('rev-parse', 'HEAD')
  const remote = await git('rev-parse', `origin/${branch}`)
  const short = commit.slice(0, 9)

  if (await isAncestor(root, commit, remote)) {
    say(`${short} is already on origin/${branch}`)
  } else {
    if (!(await isAncestor(root, remote, commit))) {
      throw new Error(
        `origin/${branch} has commits this checkout lacks: git pull --rebase, then ship again`,
      )
    }
    say(`publishing:\n${await git('log', '--oneline', `${remote}..${commit}`)}`)
    // A failed release never becomes live, so this wait is short and does not
    // hold back the push that fixes it.
    if (
      live &&
      !(await waitLive({
        root,
        live,
        commit: remote,
        seconds: previousWait,
        poll,
      }))
    ) {
      say(
        `warning: the previous release ${remote.slice(0, 9)} is not live; publishing anyway`,
      )
    }
    const tree = checkoutPath({ commonDir, env })
    try {
      await prepareCheckout({ root, tree, commit, env })
      await pushCommit({ root, tree, commit, branch, env, say })
    } finally {
      await removeCheckout({ root, tree, say })
    }
    say(`published ${short} to origin/${branch}`)
  }
  if (!live) return
  say('waiting for production')
  if (!(await waitLive({ root, live, commit, seconds: deployWait, poll }))) {
    throw new Error(`${short} is on origin/${branch} but NOT live`)
  }
  say(`live: ${short}`)
}
