/** The manager each lockfile belongs to, the one of the shipped workflow first. */
export const LOCKFILE_MANAGERS: [
  file: string,
  manager: 'pnpm' | 'npm' | 'yarn' | 'bun',
][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
]
