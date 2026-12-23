import semver from 'semver'

const { intersects, satisfies, validRange } = semver

/**
 * The ranges that `manifests` declare for the package of an override and that
 * the override changes, the way pnpm picks them: its selector has no range, or
 * one that intersects the declared range. A parent in the selector limits the
 * manifests.
 */
export function rangesAskedFor({ name, range, parent }, manifests) {
  return manifests
    .filter(
      (manifest) =>
        !parent ||
        (manifest.name === parent.name &&
          (!parent.range ||
            satisfies(manifest.version ?? '', parent.range, {
              includePrerelease: true,
            }))),
    )
    .flatMap(({ dependencies, devDependencies, optionalDependencies }) => [
      dependencies?.[name],
      devDependencies?.[name],
      optionalDependencies?.[name],
    ])
    .filter(
      (asked) =>
        typeof asked === 'string' &&
        (!range ||
          asked === range ||
          !validRange(asked) ||
          (validRange(range) && intersects(asked, range))),
    )
}
