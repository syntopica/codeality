/// The number of leading spaces of [line].
func indentDepth(_ line: String) -> Int {
  line.prefix { $0 == " " }.count
}
