/**
 * `codeality install [path...] [--workspace [root]] [--write] [--json]
 * [--offline] [--allow-dirty] [--only <ecosystem|check-id>] [--profile
 * <template>]`. Returns `{ options }`, or `{ error }` for an invalid
 * invocation (exit 2).
 */
export function parseInstallArgs(argv) {
  const options = {
    paths: [],
    workspace: false,
    root: null,
    write: false,
    json: false,
    offline: false,
    allowDirty: false,
    only: null,
    profile: null,
  }
  const flags = {
    '--write': 'write',
    '--json': 'json',
    '--offline': 'offline',
    '--allow-dirty': 'allowDirty',
  }
  const valued = { '--only': 'only', '--profile': 'profile' }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    const next = argv[index + 1]
    const hasValue = next != null && !next.startsWith('-')
    if (flags[arg]) options[flags[arg]] = true
    else if (arg === '--workspace') {
      options.workspace = true
      if (hasValue) {
        options.root = next
        index += 1
      }
    } else if (valued[arg]) {
      if (!hasValue) return { error: `${arg} needs a value` }
      options[valued[arg]] = next
      index += 1
    } else if (arg.startsWith('-')) {
      return { error: `unknown option ${arg}` }
    } else {
      options.paths.push(arg)
    }
  }
  if (options.workspace && options.paths.length) {
    return { error: 'give the workspace root after --workspace, not a path' }
  }
  return { options }
}
