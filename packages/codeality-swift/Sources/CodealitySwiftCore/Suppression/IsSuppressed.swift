/// Whether a suppression covers [finding]: for the whole file, or on the first
/// or last line of what it reports (nothing may follow the opening quotes of a
/// multi-line string). An inline one never covers a file-level rule, and nothing
/// covers a parse failure: a file that does not parse was not checked.
func isSuppressed(_ finding: Finding, _ suppressions: [Suppression]) -> Bool {
  let lines: [Int?] =
    fileLevelRules.contains(finding.code)
    ? [nil] : [nil, finding.location.line, finding.endLine]
  return finding.code != .bsw000
    && suppressions.contains { $0.code == finding.code.code && lines.contains($0.line) }
}
