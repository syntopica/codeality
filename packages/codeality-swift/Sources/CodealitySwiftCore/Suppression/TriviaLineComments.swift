import SwiftSyntax

/// The line comments of [trivia], which starts at [start].
func triviaLineComments(
  _ trivia: Trivia, at start: AbsolutePosition, _ converter: SourceLocationConverter
) -> [(text: String, line: Int)] {
  var position = start
  var comments: [(text: String, line: Int)] = []
  for piece in trivia {
    switch piece {
    case .lineComment(let text), .docLineComment(let text):
      comments.append((text, converter.location(for: position).line))
    default: break
    }
    position += piece.sourceLength
  }
  return comments
}
