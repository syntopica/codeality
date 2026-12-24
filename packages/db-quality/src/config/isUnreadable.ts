/** True for the error of a folder this user may not open, or that vanished while the search ran. */
export const isUnreadable = (error: unknown): boolean =>
  ['EACCES', 'EPERM', 'ENOENT'].includes(
    (error as NodeJS.ErrnoException).code ?? '',
  )
