/** The command that runs a package.json script; pnpm where none is declared. */
export function runScriptCommand(manager, script) {
  return !manager || manager === 'pnpm'
    ? `pnpm ${script}`
    : `${manager} run ${script}`
}
