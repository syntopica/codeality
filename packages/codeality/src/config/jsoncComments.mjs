import { createScanner, SyntaxKind } from 'jsonc-parser'

/** The comments of a JSONC text as `{ start, end, value }`, in order. */
export function jsoncComments(text) {
  const scanner = createScanner(text, false)
  const comments = []
  for (
    let kind = scanner.scan();
    kind !== SyntaxKind.EOF;
    kind = scanner.scan()
  ) {
    if (
      kind !== SyntaxKind.LineCommentTrivia &&
      kind !== SyntaxKind.BlockCommentTrivia
    ) {
      continue
    }
    const start = scanner.getTokenOffset()
    const raw = scanner.getTokenValue()
    comments.push({
      start,
      end: start + scanner.getTokenLength(),
      value: raw.replace(/^\/[/*]/, '').replace(/\*\/$/, ''),
    })
  }
  return comments
}
