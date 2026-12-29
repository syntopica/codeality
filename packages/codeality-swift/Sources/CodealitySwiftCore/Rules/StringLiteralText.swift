import SwiftParser
import SwiftSyntax

/// The static text of [literal] as the program sees it, escapes resolved;
/// each interpolation reads as `x`, as in codeality-dart. A literal that did
/// not lex reads as written.
func stringLiteralText(_ literal: StringLiteralExprSyntax) -> String {
  literal.segments.map { segment in
    guard let plain = segment.as(StringSegmentSyntax.self) else { return "x" }
    // Alone in its literal, so that swift-syntax decodes it.
    return literal.with(\.segments, [segment]).representedLiteralValue ?? plain.content.text
  }.joined()
}
