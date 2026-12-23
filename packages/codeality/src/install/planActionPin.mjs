import { readProjectFile } from '../config/readProjectFile.mjs'
import { listActionRefs } from '../conformance/listActionRefs.mjs'
import { pinAction } from './pinAction.mjs'

/**
 * Pins an action to the commit its tag points at now, in every workflow that
 * uses it: the code that already runs, so nothing new is trusted. The updater
 * offers later releases once they have aged. Null (a person decides) when the
 * reference is a branch or a named tag, when the tag could not be read, or
 * when a line is written in a form the edit does not reach.
 */
export async function planActionPin(ctx, finding) {
  const from = finding.data.ref
  const at = from.lastIndexOf('@')
  const tag = from.slice(at + 1)
  if (!/^v?\d+(?:\.\d+){0,2}$/.test(tag)) return null
  const repository = from.slice(0, at).split('/').slice(0, 2).join('/')
  const { status, commit, version } = await ctx.lookup(
    'action',
    `${repository}@${tag}`,
  )
  if (status !== 'ok') return null
  const edit = { type: 'pin-action', from, commit, version }
  const paths = [...new Set(finding.evidence.map(({ path }) => path))]
  for (const path of paths) {
    const text = await readProjectFile(ctx.repo.root, path)
    const left = listActionRefs(pinAction(text, edit))
    if (left.some(({ ref }) => ref === from)) return null
  }
  return paths.map((path) => ({
    kind: 'file',
    check: finding.id,
    subject: finding.subject,
    project: '.',
    path,
    edit,
  }))
}
