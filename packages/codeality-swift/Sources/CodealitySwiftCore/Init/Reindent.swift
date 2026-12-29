/// [job] moved from the depth it is written at to [depth].
func reindent(_ job: String, _ depth: Int) -> String {
  let written = indentDepth(job)
  return rawLines(job)
    .map { $0.isEmpty ? $0 : String(repeating: " ", count: depth) + $0.dropFirst(written) }
    .joined(separator: "\n")
}
