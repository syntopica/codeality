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

/** The body of applyPlan, for the run that holds the lock of the worktree. */
export async function applyLockedPlan(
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
