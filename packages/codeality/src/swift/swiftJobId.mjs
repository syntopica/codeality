/**
 * The CI job id a Swift project path asks for: `swift` at the repository root,
 * else `swift-` plus the path with everything but ASCII letters and digits
 * turned into `-`, as `PathJobId.swift` of codeality-swift writes it.
 */
export function swiftJobId(projectPath) {
  return projectPath === '.'
    ? 'swift'
    : `swift-${projectPath.replaceAll(/[^a-z0-9]/giu, '-')}`
}
