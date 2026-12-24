import semver from 'semver'

/**
 * The semver range a dependency specifier asks the registry for, or null when
 * it asks for something else: a workspace link, a git, file or URL source, a
 * tag, or an `npm:` alias of another package. Those are deliberate choices,
 * not drift.
 */
export function registryRange(name, specifier) {
  if (typeof specifier !== 'string') return null
  let range = specifier
  if (specifier.startsWith('npm:')) {
    const alias = specifier.slice('npm:'.length)
    const at = alias.lastIndexOf('@')
    if (alias.slice(0, at) !== name) return null
    range = alias.slice(at + 1)
  }
  return semver.validRange(range) && range
}
