/**
 * `codeality doctor [path] [--workspace [root]] [--json] [--offline]
 * [--strict] [--only <ecosystem|check-id>]`. Returns `{ options }`, or
 * `{ error }` for an invalid invocation (exit 2).
 */
export function parseDoctorArgs(argv) {
  const options = {
    path: null,
    workspace: false,
    root: null,
    json: false,
    offline: false,
    strict: false,
    only: null,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    const next = argv[index + 1]
    if (arg === '--json') options.json = true
    else if (arg === '--offline') options.offline = true
    else if (arg === '--strict') options.strict = true
    else if (arg === '--workspace') {
      options.workspace = true
      if (next != null && !next.startsWith('-')) {
        options.root = next
        index += 1
      }
    } else if (arg === '--only') {
      if (next == null || next.startsWith('-')) {
        return { error: '--only needs an ecosystem or a check id' }
      }
      options.only = next
      index += 1
    } else if (arg.startsWith('-')) {
      return { error: `unknown option ${arg}` }
    } else if (options.path == null) {
      options.path = arg
    } else {
      return { error: `unexpected argument ${arg}` }
    }
  }
  if (options.workspace && options.path != null) {
    return { error: 'give the workspace root after --workspace, not a path' }
  }
  return { options }
}
