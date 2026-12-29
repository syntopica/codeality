/// [workflow] without job [jobId]: the lines from its key to the next job,
/// less the blank lines and comments that lead into that. The parser finds
/// the keys, so a quoted key, a trailing comment or a nested key of the same
/// name is told apart.
func removeJob(_ workflow: String, _ jobId: String) -> String {
  var lines = rawLines(workflow)
  var end = jobsBlockEnd(lines)
  var start: Int?
  for key in jobKeys(workflow) {
    guard let line = key.mark?.line else { continue }
    if key.string == jobId {
      start = line - 1
    } else if start != nil, line <= end {
      end = line - 1
    }
  }
  guard let start, end > start else { return workflow }
  while end > start + 1 && isJobGap(lines[end - 1], indentDepth(lines[start])) { end -= 1 }
  lines.removeSubrange(start..<end)
  return lines.joined(separator: "\n")
}
