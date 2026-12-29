/// Whether [line] separates two jobs: a blank one, or a comment no deeper
/// than the job keys, at [depth].
func isJobGap(_ line: String, _ depth: Int) -> Bool {
  let text = line.drop(while: \.isWhitespace)
  return text.isEmpty || (text.hasPrefix("#") && indentDepth(line) <= depth)
}
