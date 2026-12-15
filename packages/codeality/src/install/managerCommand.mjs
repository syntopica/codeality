const COMMANDS = {
  pnpm: {
    add: ['pnpm', 'add', '-D', '--ignore-scripts'],
    update: ['pnpm', 'update', '--ignore-scripts'],
    install: ['pnpm', 'install', '--ignore-scripts'],
    hooks: ['pnpm', 'exec', 'lefthook', 'install'],
  },
  npm: {
    add: ['npm', 'install', '-D', '--ignore-scripts'],
    update: ['npm', 'update', '--ignore-scripts'],
    install: ['npm', 'install', '--ignore-scripts'],
    hooks: ['npx', 'lefthook', 'install'],
  },
  // yarn has no flag that turns lifecycle scripts off for one command; the
  // runner sets YARN_ENABLE_SCRIPTS=false instead. `yarn exec`, because
  // `yarn lefthook` would run a package.json script of that name first.
  yarn: {
    add: ['yarn', 'add', '-D'],
    update: ['yarn', 'up'],
    install: ['yarn', 'install'],
    hooks: ['yarn', 'exec', 'lefthook', 'install'],
  },
  bun: {
    add: ['bun', 'add', '-d', '--ignore-scripts'],
    update: ['bun', 'update', '--ignore-scripts'],
    install: ['bun', 'install', '--ignore-scripts'],
    hooks: ['bunx', 'lefthook', 'install'],
  },
}

/**
 * The argv that performs a planned command with the project's own package
 * manager, which is what regenerates its lockfile; lifecycle scripts stay
 * off where the manager has a flag for it. `workspaceRoot` adds pnpm's `-w`,
 * without which `pnpm add` refuses the root of a workspace. Null for a
 * manager it does not know: nothing is guessed.
 */
export function managerCommand(manager, command, { workspaceRoot = false }) {
  const base = COMMANDS[manager]?.[command.action]
  if (!base) return null
  return [
    ...base,
    ...(workspaceRoot && manager === 'pnpm' && command.action === 'add'
      ? ['-w']
      : []),
    ...(command.packages ?? []),
  ]
}
