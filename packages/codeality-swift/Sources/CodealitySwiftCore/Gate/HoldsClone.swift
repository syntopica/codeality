import SwiftParser
import SwiftSyntax

/// Whether jscpd must have analysed [text]. It leaves out files too short for
/// a clone, over 1000 lines or 1 MB, and counts tokens its own way, so only a
/// file well inside those limits proves that the scan missed it.
func holdsClone(_ text: String, minTokens: Int) -> Bool {
  let lines = sourceLines(text).count
  guard lines >= 10, lines < 900, text.utf8.count < 900_000 else { return false }
  let tokens = Parser.parse(source: text).tokens(viewMode: .sourceAccurate)
  return Array(tokens.prefix(2 * minTokens)).count == 2 * minTokens
}
