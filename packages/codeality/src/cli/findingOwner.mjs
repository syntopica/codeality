/** The finding ids that differ from the id of the check that emits them. */
const OWNERS = [
  [/^(gate:|check-entrypoints$)/, 'ci:gates'],
  [/^action-pin:/, 'workflow:pins'],
  [/^migration:/, 'migration'],
  [/^version:/, 'npm:version-ranges'],
  [/^tsconfig-project:/, 'npm:tsconfig-projects'],
  [/^tsconfig-preset:/, 'npm:tsconfig-presets'],
  [/^coverage(-run)?$/, 'npm:coverage-thresholds'],
  [/^slow-tests$/, 'npm:slow-test-reporter'],
  [/^lint-script$/, 'npm:lint-flag'],
  [/^py-/, 'python:conformance'],
  [/^dart-/, 'dart:conformance'],
  [/^go-/, 'go:conformance'],
  [/^swift-/, 'swift:conformance'],
]

/** The check that emits finding `id`, or null when the two share their id. */
export function findingOwner(id) {
  return OWNERS.find(([pattern]) => pattern.test(id))?.[1] ?? null
}
