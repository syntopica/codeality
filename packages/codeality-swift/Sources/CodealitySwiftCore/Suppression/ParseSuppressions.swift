/// Every suppression comment in [file]. A file-wide one without a reason is
/// not a suppression.
func parseSuppressions(_ file: SourceFile) -> [Suppression] {
  lineComments(file).compactMap { comment in
    if let match = comment.text.firstMatch(of: SuppressionPatterns.fileWide) {
      return Suppression(code: String(match.code), line: nil)
    }
    if let match = comment.text.firstMatch(of: SuppressionPatterns.inline) {
      return Suppression(code: String(match.code), line: comment.line)
    }
    return nil
  }
}
