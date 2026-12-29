import SwiftSyntax

/// Collects every string literal, those inside another one's interpolation
/// included: each holds its own text.
final class StringLiterals: SyntaxVisitor {
  private(set) var found: [StringLiteralExprSyntax] = []

  init() { super.init(viewMode: .sourceAccurate) }

  override func visit(_ node: StringLiteralExprSyntax) -> SyntaxVisitorContinueKind {
    found.append(node)
    return .visitChildren
  }
}
