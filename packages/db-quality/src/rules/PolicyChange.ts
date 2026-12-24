/** One `create`, `alter`, `rename` or `drop` of a policy, read from a normalized statement. */
export type PolicyChange = {
  kind: 'create' | 'alter' | 'rename' | 'drop'
  table: string
  name: string
  newName?: string
  restrictive?: boolean
  using?: string
  check?: string
}
