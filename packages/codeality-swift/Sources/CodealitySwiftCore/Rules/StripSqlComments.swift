import Foundation

/// [text] with a line break where each SQL comment was. A `/*` past the last
/// `*/` never closes, so nothing is searched for it: a minified script holds
/// thousands of them, in strings such as `image/*`.
func stripSqlComments(_ text: String) -> String {
  let source = text as NSString
  let comment = sqlRegex(SqlPatterns.comment)
  let lastCloser = source.range(of: "*/", options: [.backwards, .literal]).location
  var kept: [String] = []
  var start = 0
  var position = 0
  // One walk over the matches would miss a comment opening inside what an
  // earlier match took, so each is searched from where the last one ended.
  while let match = comment.firstMatch(
    in: text, options: [.withTransparentBounds, .withoutAnchoringBounds],
    range: NSRange(location: position, length: source.length - position))
  {
    position = NSMaxRange(match.range)
    if source.substring(with: match.range) == "/*" {
      if lastCloser == NSNotFound || position > lastCloser { continue }
      let rest = NSRange(location: position, length: source.length - position)
      position = NSMaxRange(source.range(of: "*/", options: .literal, range: rest))
    }
    kept.append(
      source.substring(with: NSRange(location: start, length: match.range.location - start)))
    start = position
  }
  return (kept + [source.substring(from: start)]).joined(separator: "\n")
}
