import Foundation

/// [text] with a line break where each SQL comment was. A `/*` past the last
/// `*/` never closes, so nothing is searched for it: a minified script holds
/// thousands of them, in strings such as `image/*`.
func stripSqlComments(_ text: String) -> String {
  let source = text as NSString
  let lastCloser = source.range(of: "*/", options: [.backwards, .literal]).location
  // One pass for all of them: on Linux every search of a regular expression
  // converts the whole text first.
  var lines = SqlChains.lineComment.matches(
    in: text, range: NSRange(location: 0, length: source.length)
  ).map(\.range)[...]
  var block = nextBlockComment(in: source, from: 0, lastCloser: lastCloser)
  var kept: [String] = []
  var start = 0
  while let comment = [lines.first, block].compactMap({ $0 }).min(by: { $0.location < $1.location })
  {
    kept.append(
      source.substring(with: NSRange(location: start, length: comment.location - start)))
    start = NSMaxRange(comment)
    // What opens inside the comment is part of it.
    lines = lines.drop { $0.location < start }
    if let open = block, open.location < start {
      block = nextBlockComment(in: source, from: start, lastCloser: lastCloser)
    }
  }
  return (kept + [source.substring(from: start)]).joined(separator: "\n")
}
