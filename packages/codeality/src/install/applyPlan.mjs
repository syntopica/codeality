import { applyLockedPlan } from './applyLockedPlan.mjs'
import { lockInstall } from './lockInstall.mjs'

/**
 * Applies a plan to a repository, or leaves it as it was. In order: refuse
 * while another run holds the lock of the worktree; restore
 * what a killed run left behind, or refuse when its files were edited since;
 * refuse when a file the plan touches has uncommitted changes (unless
 * `allowDirty`); record every such file in the journal; write each planned file after checking it still has the content
 * it was planned against; run each command with `run(argv, { cwd })`, where
 * `commandFor(command)` gives the argv (by default the one the plan carries). Any failure restores the journal.
 *
 * Returns `{ status: 'applied' | 'refused' | 'failed', written, ran,
 * restored, reason? }`. It never stages or commits.
 */
export async function applyPlan(root, plan, options) {
  const release = await (options.lock ?? lockInstall)(root)
  if (!release) {
    return {
      written: [],
      ran: [],
      restored: [],
      status: 'refused',
      reason: 'another install --write is running in this worktree',
    }
  }
  try {
    return await applyLockedPlan(root, plan, options)
  } finally {
    await release()
  }
}
