/**
 * Pins an action to its latest release, in every workflow that uses it. Null
 * (a person decides) when the reference is a branch or a named tag, which says
 * no version, or when the latest release could not be read.
 */
export async function planActionPin(ctx, finding) {
  const from = finding.data.ref
  const at = from.lastIndexOf('@')
  if (!/^v?\d+(?:\.\d+){0,2}$/.test(from.slice(at + 1))) return null
  const repository = from.slice(0, at).split('/').slice(0, 2).join('/')
  const { status, commit, version } = await ctx.lookup('action', repository)
  if (status !== 'ok') return null
  return [...new Set(finding.evidence.map(({ path }) => path))].map((path) => ({
    kind: 'file',
    check: finding.id,
    subject: finding.subject,
    project: '.',
    path,
    edit: { type: 'pin-action', from, commit, version },
  }))
}
