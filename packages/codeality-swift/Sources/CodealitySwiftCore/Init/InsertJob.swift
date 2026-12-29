/// [workflow] with [jobText] inserted at the end of its `jobs:` block, as
/// deep as the jobs that are there and with the file's line ends. It works on
/// the text, so every other line keeps its bytes and comments.
func insertJob(_ workflow: String, _ jobText: String) -> String {
  var job = jobText
  if let column = jobKeys(workflow).first?.mark?.column { job = reindent(job, column - 1) }
  let crlf = workflow.contains("\r\n")
  if crlf { job = job.replacingOccurrences(of: "\n", with: "\r\n") }
  var lines = rawLines(workflow)
  if lines.last == "" { lines.removeLast() }
  var end = jobsBlockEnd(lines)
  while end > 0 && end < lines.count && lines[end - 1].allSatisfy(\.isWhitespace) { end -= 1 }
  let before = lines[..<end].joined(separator: "\n")
  let after = lines[end...].joined(separator: "\n")
  let lineEnd = crlf && before.utf8.last != UInt8(ascii: "\r") ? "\r\n" : "\n"
  return before + lineEnd + job + (after.isEmpty ? "" : after + "\n")
}
