import { checksFor } from '../doctor/registry.mjs'

const ECOSYSTEMS = ['npm', 'python', 'dart', 'go', 'swift', 'rust', 'repo']

/** The message for an `--only` that names no check or ecosystem, else null. */
export function unknownOnly(only) {
  const known =
    !only ||
    ECOSYSTEMS.includes(only) ||
    ECOSYSTEMS.some((ecosystem) =>
      checksFor(ecosystem).some((check) => check.id === only),
    )
  return known
    ? null
    : `--only ${only} names no check or ecosystem (see codeality explain <id>)`
}
