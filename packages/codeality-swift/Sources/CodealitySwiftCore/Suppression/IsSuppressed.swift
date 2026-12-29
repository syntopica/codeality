/// Whether a suppression covers [finding]: for the whole file, or on the first
/// or last line of what it reports (nothing may follow the opening quotes of a
/// multi-line string). A parse failure is never covered: a file that does not
/// parse was not checked.
func isSuppressed(_ finding: Finding, _ suppressions: [Suppression]) -> Bool {
  finding.code != .bsw000
    && suppressions.contains {
      $0.code == finding.code.code
        && ($0.line == nil || $0.line == finding.location.line || $0.line == finding.endLine)
    }
}
