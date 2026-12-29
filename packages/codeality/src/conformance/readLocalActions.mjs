import { localActionRefs } from './localActionRefs.mjs'
import { readAction } from './readAction.mjs'

/**
 * The local actions the workflows use, and the ones those use, as
 * `{ name, path, text }`; `name` is the action's directory. A reference that
 * starts with the directory the job checks the repository out to is read
 * without it. An action that cannot be read is left out. `dirs` are read as
 * well, used or not.
 */
export async function readLocalActions(root, workflows, dirs = []) {
  const actions = new Map()
  const queue = [
    ...workflows.flatMap(({ text }) => localActionRefs(text)),
    ...dirs,
  ]
  const seen = new Set()
  while (queue.length) {
    const ref = queue.shift()
    if (seen.has(ref)) continue
    seen.add(ref)
    const action = await readAction(root, ref)
    if (!action) {
      const slash = ref.indexOf('/')
      if (slash > 0) queue.push(ref.slice(slash + 1))
      continue
    }
    actions.set(action.name, action)
    queue.push(...localActionRefs(action.text))
  }
  return [...actions.values()]
}
