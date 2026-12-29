/// [root] without `.` segments, a `..` that undoes the directory before it, or
/// repeated and trailing slashes, so the paths below it are spelled as the globs
/// and the path arguments expect them. The project itself is `.`.
func normalisedRoot(_ root: String) -> String {
  var parts: [Substring] = []
  for part in root.split(separator: "/") where part != "." {
    if part == "..", let last = parts.last, last != ".." {
      parts.removeLast()
    } else {
      parts.append(part)
    }
  }
  let path = parts.joined(separator: "/")
  if root.hasPrefix("/") { return "/" + path }
  return path.isEmpty ? "." : path
}
