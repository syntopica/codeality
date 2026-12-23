/**
 * The write scopes a workflow's top-level `permissions` give to jobs that set
 * none. A single job is left alone unless it gets `write-all`: naming the
 * scope at the top or in the job is then the same token.
 */
export function inheritedWriteScopes({ permissions, jobs }) {
  if (permissions === 'write-all') return ['write-all']
  if (typeof permissions !== 'object' || Object.keys(jobs).length < 2) return []
  if (Object.values(jobs).every((job) => job?.permissions != null)) return []
  return Object.keys(permissions ?? {}).filter(
    (scope) => permissions[scope] === 'write',
  )
}
