import SwiftSyntax

/// Every `//` and `///` comment of [file] with its line. Read from the trivia,
/// so comment marks inside a string do not count.
func lineComments(_ file: SourceFile) -> [(text: String, line: Int)] {
  file.tree.tokens(viewMode: .sourceAccurate).flatMap { token in
    triviaLineComments(token.leadingTrivia, at: token.position, file.converter)
      + triviaLineComments(
        token.trailingTrivia, at: token.endPositionBeforeTrailingTrivia,
        file.converter)
  }
}
