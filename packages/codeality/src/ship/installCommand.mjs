const COMMANDS = {
  pnpm: ['pnpm', 'install', '--frozen-lockfile', '--prefer-offline'],
  npm: ['npm', 'ci', '--prefer-offline', '--no-audit', '--no-fund'],
  yarn: ['yarn', 'install', '--frozen-lockfile'],
  bun: ['bun', 'install', '--frozen-lockfile'],
}

/**
 * The command that installs a clean checkout from its lockfile, or null for
 * a project without a JavaScript package manager.
 */
export function installCommand(manager) {
  return COMMANDS[manager] ?? null
}
