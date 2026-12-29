const KNOWN = new Set(['--check', '--soft', '--hard', '--write', '--fix', '--'])

export function parseLegacyFlags(argv) {
  const flags = {
    check: false,
    soft: false,
    hard: false,
    write: false,
    fix: false,
    unknown: [],
  }
  for (const a of argv) {
    if (a === '--check') flags.check = true
    if (a === '--soft') flags.soft = true
    if (a === '--hard') flags.hard = true
    if (a === '--write') flags.write = true
    if (a === '--fix') flags.fix = true
    // `--` is what pnpm passes on before the arguments of a script.
    if (!KNOWN.has(a)) flags.unknown.push(a)
  }
  // --fix is --check that also repairs what it can, so it implies it. Without
  // this a bare `--fix` would fall through to the default and report nothing.
  if (flags.fix) flags.check = true
  if (!flags.check && !flags.soft && !flags.hard && !flags.write) {
    flags.soft = true
  }
  return flags
}
