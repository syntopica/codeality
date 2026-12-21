/**
 * `codeality ship [--live <command>]`. Returns `{ options }`, or `{ error }`
 * for an invalid invocation (exit 2).
 */
export function parseShipArgs(argv) {
  if (!argv.length) return { options: { live: null } }
  if (argv[0] !== '--live') return { error: `unexpected argument ${argv[0]}` }
  if (!argv[1]?.trim()) {
    return { error: '--live needs a command that prints the live commit' }
  }
  if (argv.length > 2) return { error: `unexpected argument ${argv[2]}` }
  return { options: { live: argv[1] } }
}
