/// The files to compare for clones, project-relative: the ones under the
/// roots, less the generated globs, `exclude` and the shared ignore globs.
func duplicateSources(projectRoot: String, config: SwiftConfig) throws -> [String] {
  let ignored = JscpdDefaults.ignore + config.generated + config.exclude
  return try collectSourceFiles(root: projectRoot, config: config) { _ in }
    .filter { path in !ignored.contains { matchesGlob(path, $0) } }
}
