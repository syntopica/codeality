import SwiftSyntax

/// The name [token] declares, without the backticks that escape it. An
/// operator has no identifier and reads as written.
func declaredName(_ token: TokenSyntax) -> String {
  token.identifier?.name ?? token.text
}
