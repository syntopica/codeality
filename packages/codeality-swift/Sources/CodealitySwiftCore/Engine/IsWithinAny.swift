/// Whether [path] is one of [scopes] or below one; `.` is the whole project.
func isWithinAny(_ path: String, _ scopes: [String]) -> Bool {
  scopes.contains { $0 == "." || path == $0 || path.hasPrefix($0 + "/") }
}
