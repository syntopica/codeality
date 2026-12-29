import Foundation

/// Throw when no configured source root exists: after a rename the check would
/// read no source and pass, and a baseline update would drop the recorded debt.
public func requireSourceRoot(projectRoot: String, config: SwiftConfig) throws {
  let exists = config.roots.contains { root in
    var isDirectory: ObjCBool = false
    let path = URL(fileURLWithPath: projectRoot).appendingPathComponent(root).path
    return FileManager.default.fileExists(atPath: path, isDirectory: &isDirectory)
      && isDirectory.boolValue
  }
  if !exists {
    throw ConfigError(
      "no source root exists (\(config.roots.joined(separator: ", "))); set roots in "
        + configFileName)
  }
}
