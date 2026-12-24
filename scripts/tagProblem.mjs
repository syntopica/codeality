/**
 * What is wrong with a release tag, or null. `remote` holds the tags origin
 * has, or is null when it was not asked: a tag that never left this clone
 * releases nothing.
 */
export function tagProblem(tag, { local, remote }) {
  if (remote ? remote.has(tag) : local.has(tag)) return null
  return local.has(tag)
    ? `git tag \`${tag}\` is not on origin`
    : `no git tag \`${tag}\``
}
