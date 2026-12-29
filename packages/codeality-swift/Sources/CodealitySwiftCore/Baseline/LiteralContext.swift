import SwiftSyntax

/// What identifies a string [literal] that spans lines: its first line and its
/// whole text, whitespace collapsed so that indenting it changes nothing. Nil
/// for a literal on one line, which that line identifies already.
func literalContext(
  _ literal: StringLiteralExprSyntax, _ text: String, _ first: Int, _ last: Int
) -> String? {
  guard last > first else { return nil }
  let source = literal.trimmedDescription.split(whereSeparator: \.isWhitespace)
    .joined(separator: " ")
  return "\(lineContext(text, first)) \(source)"
}
