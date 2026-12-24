import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'

import { assertInside } from './assertInside.mjs'
import { contentHash } from './contentHash.mjs'
import { dirtyPaths } from './dirtyPaths.mjs'
import { journalPath } from './journalPath.mjs'
import { lockfilesOf } from './lockfilesOf.mjs'
import { readPlannedFile } from './readPlannedFile.mjs'
import { restoreJournal } from './restoreJournal.mjs'
import { restoreLeftover } from './restoreLeftover.mjs'
import { writeAtomic } from './writeAtomic.mjs'

/**
 * Applies a plan to a repository, or leaves it as it was. In order: restore
 * what a killed run left behind, or refuse when its files were edited since;
 * refuse when a file the plan touches has uncommitted changes (unless
 * `allowDirty`); record every such file in the journal; write each planned file after checking it still has the content
 * it was planned against; run each command with `run(argv, { cwd })`, where
 * `commandFor(command)` gives the argv (by default the one the plan carries). Any failure restores the journal.
 *
 * Returns `{ status: 'applied' | 'refused' | 'failed', written, ran,
 * restored, reason? }`. It never stages or commits.
 */
export async function applyPlan(
  root,
  plan,
  { allowDirty = false, run, commandFor = (command) => command.argv },
) {
  const { restored, reason } = await restoreLeftover(root)
  const touched = [
    ...new Set([
      ...plan.files.map((file) => file.path),
      // Installing hooks writes inside the git directory only.
      ...plan.commands
        .filter((command) => command.action !== 'hooks')
        .flatMap(
          (command) =>
            command.operations?.find(({ touches }) => touches)?.touches ??
            lockfilesOf(command.project),
        ),
    ]),
  ]
  const result = { written: [], ran: [], restored }
  if (reason) return { ...result, status: 'refused', reason }
  if (!allowDirty) {
    const dirty = await dirtyPaths(root, touched)
    if (dirty.length) {
      return {
        ...result,
        status: 'refused',
        reason: `uncommitted changes in ${dirty.join(', ')}`,
      }
    }
  }
  // Before the journal: restoring it would write through the same link.
  for (const path of touched) await assertInside(root, path)
  const files = {}
  for (const path of touched) {
    files[path] =
      (await readPlannedFile(root, path))?.toString('base64') ?? null
  }
  const journal = await journalPath(root)
  // What the next run may undo if this one is killed.
  const written = Object.fromEntries(
    plan.files.map((file) => [file.path, contentHash(file.text)]),
  )
  await writeAtomic(journal, JSON.stringify({ files, written }))
  try {
    for (const file of plan.files) {
      if (contentHash(await readPlannedFile(root, file.path)) !== file.expect) {
        throw new Error(`${file.path} changed since it was planned`)
      }
      await writeAtomic(resolve(root, file.path), file.text)
      result.written.push(file.path)
    }
    for (const command of plan.commands) {
      const argv = await commandFor(command)
      const { code, output } = await run(argv, {
        cwd: resolve(root, command.project),
      })
      if (code !== 0) {
        // The last lines of the manager's own output say why.
        const tail = (output ?? '').trim().split('\n').slice(-5).join('\n')
        throw new Error(
          `${argv.join(' ')} exited ${code}${tail ? `\n${tail}` : ''}`,
        )
      }
      result.ran.push(argv)
      for (const path of touched) {
        written[path] = contentHash(await readPlannedFile(root, path))
      }
      await writeAtomic(journal, JSON.stringify({ files, written }))
    }
  } catch (error) {
    await restoreJournal(root)
    return { ...result, written: [], status: 'failed', reason: error.message }
  }
  await rm(journal, { force: true })
  return { ...result, status: 'applied' }
}
