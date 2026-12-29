import Foundation

/// The [files] named by the path [arguments], or all of them without any.
///
/// Hooks pass staged files, so an existing `.swift` file the configuration
/// leaves out is reported through [warn] and skipped. Any other argument that
/// names no file is an error: a typo would otherwise check nothing and pass.
func selectFiles(
  projectRoot: String, config: SwiftConfig, files: [String], arguments: [String],
  warn: (String) -> Void
) throws -> [String] {
  if arguments.isEmpty { return files }
  let leftOut = config.exclude + config.generated
  let kept = files.filter { path in !leftOut.contains { matchesGlob(path, $0) } }
  var targets: [String] = []
  for argument in arguments {
    let target = targetPath(projectRoot, argument)
    if kept.contains(where: { isWithinAny($0, [target]) }) {
      targets.append(target)
    } else if argument.hasSuffix(".swift")
      && FileManager.default.fileExists(
        atPath: URL(
          fileURLWithPath: argument,
          relativeTo: URL(fileURLWithPath: projectRoot, isDirectory: true)
        ).path)
    {
      warn("\(argument) not checked: outside the configured roots or excluded")
    } else {
      throw ConfigError(
        "path \"\(argument)\" matches no Swift file under the configured roots; "
          + "paths are relative to the project root")
    }
  }
  return files.filter { path in targets.contains { isWithinAny(path, [$0]) } }
}
