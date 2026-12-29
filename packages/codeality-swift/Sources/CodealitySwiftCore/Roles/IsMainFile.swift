/// `main.swift` holds the top-level statements of a program; Swift gives the
/// name that meaning, so it needs no configuration.
func isMainFile(_ path: String) -> Bool {
  path.split(separator: "/").last == "main.swift"
}
