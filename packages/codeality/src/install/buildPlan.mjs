import { applyEdit } from './applyEdit.mjs'
import { compareOperations } from './compareOperations.mjs'
import { contentHash } from './contentHash.mjs'

const DEPENDENCY_FIELDS = new Set([
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
])
const ACTIONS = ['add', 'update', 'install', 'upgrade', 'lock', 'hooks']

/**
 * Turns the operations collected from open findings into one plan for a
 * repository. `collected` is `[{ finding, operations }]`, `operations` null
 * or empty when nothing can be automated; `read(path)` returns a file's text
 * or null. Pure apart from `read`: nothing is written here.
 *
 * - `files`: one entry per path, its edits chained in a fixed order, with
 *   the hash of the text read (`expect`) and of the result (`post`).
 * - `commands`: one per project and action, packages merged. A changed
 *   dependency in a package.json or a catalog adds an `install` there, unless an `add`
 *   or an `update` already reinstalls.
 * - `conflicts`: edits that would overwrite what install does not own; only
 *   that edit is dropped.
 * - `manual`: error and warning findings with no operation, and the steps a
 *   planner left to a person beside its operations.
 */
export async function buildPlan({ collected, read }) {
  const manual = []
  const operations = []
  for (const { finding, operations: planned } of collected) {
    if (planned?.length) operations.push(...planned)
    else if (planned == null && finding.severity !== 'info') {
      manual.push({
        check: finding.id,
        subject: finding.subject,
        project: finding.project,
        text: finding.fix?.text ?? finding.actual,
      })
    }
  }
  operations.sort(compareOperations)

  const files = []
  const conflicts = []
  const commands = new Map()
  const command = (project, action, operation) => {
    const key = `${project}\n${action}`
    if (!commands.has(key)) {
      commands.set(key, { project, action, packages: [], operations: [] })
    }
    const entry = commands.get(key)
    entry.packages.push(...(operation.packages ?? []))
    entry.operations.push(operation)
  }

  const byPath = new Map()
  for (const operation of operations) {
    if (operation.kind === 'manual') {
      const { check, subject, project, text } = operation
      manual.push({ check, subject, project, text })
    } else if (operation.kind === 'command') {
      command(operation.project, operation.action, operation)
    } else {
      if (!byPath.has(operation.path)) byPath.set(operation.path, [])
      byPath.get(operation.path).push(operation)
    }
  }
  for (const [path, edits] of byPath) {
    const original = await read(path)
    let text = original
    const applied = []
    for (const operation of edits) {
      const result = applyEdit(text, operation.edit)
      if (result.conflict) {
        conflicts.push({
          check: operation.check,
          subject: operation.subject,
          project: operation.project,
          path,
          reason: result.conflict,
          proposed: result.proposed ?? null,
        })
        continue
      }
      if (result.text === text) continue
      text = result.text
      applied.push(operation)
      if (
        operation.edit.type === 'catalog-set' ||
        (operation.edit.type === 'json-set' &&
          path.endsWith('package.json') &&
          DEPENDENCY_FIELDS.has(operation.edit.pointer[0]))
      ) {
        command(operation.project, 'install', operation)
      }
    }
    if (text !== original) {
      files.push({
        path,
        expect: contentHash(original),
        post: contentHash(text),
        text,
        operations: applied,
      })
    }
  }

  const reinstalls = new Set(
    [...commands.values()]
      .filter(({ action }) => action === 'add' || action === 'update')
      .map(({ project }) => project),
  )
  return {
    files,
    commands: [...commands.values()]
      .filter(
        ({ project, action }) =>
          action !== 'install' || !reinstalls.has(project),
      )
      .map((entry) => ({
        ...entry,
        packages: [...new Set(entry.packages)].sort(),
      }))
      .sort(
        (a, b) =>
          a.project.localeCompare(b.project) ||
          ACTIONS.indexOf(a.action) - ACTIONS.indexOf(b.action),
      ),
    conflicts,
    manual: manual.sort(compareOperations),
  }
}
