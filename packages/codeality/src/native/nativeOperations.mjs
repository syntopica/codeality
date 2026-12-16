import { relockCommand } from './relockCommand.mjs'

const MANIFESTS = /(?:^|\/)(?:pyproject\.toml|pubspec\.yaml)$/

/**
 * The entries of a native plan as install operations, plus the relock a
 * changed manifest needs. Null when none of them has anything to do.
 */
export async function nativeOperations(ctx, finding, entries) {
  const base = {
    check: finding.id,
    subject: finding.subject,
    project: ctx.project.path,
  }
  const operations = entries.map(
    ({ path, disposition, detail, content, base: expect }) => ({
      ...base,
      kind: 'file',
      path,
      edit:
        disposition === 'create'
          ? { type: 'create', content }
          : disposition === 'merge'
            ? { type: 'merge', base: expect, content, detail }
            : { type: 'conflict', reason: detail },
    }),
  )
  if (!operations.length) return null
  const merged = operations.some(
    ({ path, edit }) => edit.type === 'merge' && MANIFESTS.test(path),
  )
  const relock = merged ? await relockCommand(ctx.project) : null
  if (relock) {
    operations.push({ ...base, kind: 'command', action: 'lock', ...relock })
  }
  return operations
}
