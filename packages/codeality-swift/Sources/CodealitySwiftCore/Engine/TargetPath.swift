import Foundation

/// The project-relative spelling of the path [argument], which may be absolute
/// or start with `./`. One outside the project starts with `..`, as the files
/// of a root such as `../Shared` do. A relative one is read from [projectRoot], which itself
/// is `.`.
func targetPath(_ projectRoot: String, _ argument: String) -> String {
  let base = URL(fileURLWithPath: projectRoot, isDirectory: true)
  let root = base.standardizedFileURL.path
  let absolute = URL(fileURLWithPath: argument, relativeTo: base).standardizedFileURL.path
  if absolute == root { return "." }
  if absolute.hasPrefix(root + "/") { return String(absolute.dropFirst(root.count + 1)) }
  // The shell and the process may spell one directory differently through a
  // symlink, as macOS does for its temporary directories.
  let resolved = URL(fileURLWithPath: absolute).resolvingSymlinksInPath().path
  if resolved == base.resolvingSymlinksInPath().path { return "." }
  let inside = relativePath(absolute, to: root)
  return inside == absolute ? pathFromRoot(absolute, root) : inside
}
