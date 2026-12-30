/// The job id a project path asks for: `swift` at the git root, else `swift-`
/// plus its path, with what GitHub rejects in an id turned into `-`.
func pathJobId(_ workingDirectory: String) -> String {
  if workingDirectory == "." { return "swift" }
  return "swift-"
    + workingDirectory.map { $0.isASCII && ($0.isLetter || $0.isNumber) ? String($0) : "-" }
    .joined()
}
