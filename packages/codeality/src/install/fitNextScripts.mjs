import semver from 'semver'

const TYPEGEN = 'next typegen && '

/**
 * The scripts without their `next typegen` step when the project's `next`
 * range starts below 15.5, the first release that has the command.
 */
export function fitNextScripts(scripts, range) {
  const oldest = semver.validRange(range) && semver.minVersion(range)
  if (!oldest || semver.gte(oldest, '15.5.0')) return scripts
  return Object.fromEntries(
    Object.entries(scripts).map(([name, value]) => [
      name,
      value.replace(TYPEGEN, ''),
    ]),
  )
}
