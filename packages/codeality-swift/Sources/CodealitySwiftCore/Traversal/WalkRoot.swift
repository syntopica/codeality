import Foundation

/// Project-relative POSIX paths of the `.swift` files under [root], skipping
/// hidden and excluded directories. A link to a file is read like a file; a
/// link to a directory is only reported through [warn], since following it
/// could loop or read files twice. A directory that cannot be read is an
/// infrastructure error: walking past it would pass while hiding its findings.
func walkRoot(projectRoot: String, root: String, warn: (String) -> Void) throws -> [String] {
  let base = URL(fileURLWithPath: projectRoot).appendingPathComponent(root)
  var files: [String] = []
  for name in try listDirectory(base.resolvingSymlinksInPath().path, named: root) {
    let relative = root == "." ? name : root + "/" + name
    let path = base.appendingPathComponent(name).path
    let type = try fileType(path, named: relative)
    var isDirectory: ObjCBool = false
    // Follows links; a broken one is not found and drops out.
    guard FileManager.default.fileExists(atPath: path, isDirectory: &isDirectory) else { continue }
    if isDirectory.boolValue {
      if name.hasPrefix(".") || defaultExcludes.contains(name) { continue }
      if root == "." && projectRootExcludes.contains(name) { continue }
      if type == .typeSymbolicLink {
        warn("linked directory \(relative) not followed")
        continue
      }
      files += try walkRoot(projectRoot: projectRoot, root: relative, warn: warn)
    } else if name.hasSuffix(".swift") {
      files.append(relative)
    }
  }
  return files
}
