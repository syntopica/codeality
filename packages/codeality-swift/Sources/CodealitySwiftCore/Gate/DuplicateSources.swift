/// The files to compare for clones, project-relative: the ones `check` judges,
/// so neither excluded nor generated.
func duplicateSources(projectRoot: String, config: SwiftConfig) throws -> [String] {
  try collectSourceFiles(root: projectRoot, config: config) { _ in }
    .filter { !isLeftOut($0, projectRoot: projectRoot, config: config) }
}
