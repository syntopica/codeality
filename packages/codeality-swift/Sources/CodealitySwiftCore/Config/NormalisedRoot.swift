/// [root] without `.` segments or repeated and trailing slashes, so the paths
/// below it are spelled as the globs expect them. The project itself is `.`.
func normalisedRoot(_ root: String) -> String {
  let path = root.split(separator: "/").filter { $0 != "." }.joined(separator: "/")
  if root.hasPrefix("/") { return "/" + path }
  return path.isEmpty ? "." : path
}
