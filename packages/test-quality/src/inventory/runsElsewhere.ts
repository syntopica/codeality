/**
 * Whether a package manager call reads another manifest than the root's: a
 * flag that names a directory or a workspace, or a caller in another
 * directory. `pnpm -w` goes back to the root.
 */
export const runsElsewhere = (
  managerCall: string,
  directory: string,
): boolean => {
  const isPnpm = managerCall.startsWith('pnpm')
  if (isPnpm && /\s(?:-w|--workspace-root)(?:\s|$)/.test(managerCall)) {
    return false
  }
  return (
    directory !== '.' ||
    /\s(?:-C|-F|--(?:dir|cwd|prefix|filter|filter-prod|workspaces?))(?=[\s=]|$)(?!=\.\/?(?:\s|$))/.test(
      managerCall,
    ) ||
    (!isPnpm && /\s-w(?=[\s=])/.test(managerCall))
  )
}
