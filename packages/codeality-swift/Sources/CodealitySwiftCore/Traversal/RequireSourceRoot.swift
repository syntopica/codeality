import Foundation

/// Throw when a configured source root is not a directory: after a rename the
/// check would not read that code and pass, and a baseline update would drop its
/// recorded debt. A missing test root is only a warning.
public func requireSourceRoot(projectRoot: String, config: SwiftConfig) throws {
  let missing = config.roots.filter { root in
    var isDirectory: ObjCBool = false
    let path = URL(fileURLWithPath: projectRoot).appendingPathComponent(root).path
    return !FileManager.default.fileExists(atPath: path, isDirectory: &isDirectory)
      || !isDirectory.boolValue
  }
  if !missing.isEmpty {
    throw ConfigError(
      "source root does not exist or is not a directory: \(missing.joined(separator: ", ")); "
        + "set roots in \(configFileName)")
  }
}
