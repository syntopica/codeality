/// One warning for each inline ignore among [suppressions] that names a
/// file-level rule: it covers nothing, and a finding beside an ignore would
/// otherwise look like a defect.
func idleSuppressionWarnings(_ path: String, _ suppressions: [Suppression]) -> [String] {
  let codes = Set(fileLevelRules.map(\.code))
  return suppressions.compactMap { suppression in
    guard let line = suppression.line, codes.contains(suppression.code) else { return nil }
    return "\(path):\(line): ignore[\(suppression.code)] covers nothing, \(suppression.code) is "
      + "about the whole file; use `// codeality-swift: ignore-file[\(suppression.code)] reason: ...`"
  }
}
