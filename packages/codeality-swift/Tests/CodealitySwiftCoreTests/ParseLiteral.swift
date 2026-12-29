import SwiftParser
import SwiftSyntax
import Testing

/// The string literal [source] spells.
func parseLiteral(_ source: String) throws -> StringLiteralExprSyntax {
  var parser = Parser(source)
  return try #require(ExprSyntax.parse(from: &parser).as(StringLiteralExprSyntax.self))
}
