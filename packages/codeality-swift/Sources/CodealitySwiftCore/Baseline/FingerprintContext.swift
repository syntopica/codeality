/// What identifies [finding] inside its file: nothing for file-level rules,
/// the subject for naming rules, otherwise the context the rule gives or the
/// offending line.
func fingerprintContext(_ finding: Finding, _ text: String) -> String {
  switch finding.code {
  case .bsw001, .bsw004: ""
  case .bsw002, .bsw003: finding.subject ?? ""
  default: finding.context ?? lineContext(text, finding.location.line)
  }
}
