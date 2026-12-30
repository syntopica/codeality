import Foundation

/// The first `/* ... */` of [source] at or after [position], or nil when none
/// closes. [lastCloser] is where the last `*/` starts, or `NSNotFound`.
func nextBlockComment(in source: NSString, from position: Int, lastCloser: Int) -> NSRange? {
  guard lastCloser != NSNotFound, position < lastCloser else { return nil }
  let open = source.range(
    of: "/*", options: .literal,
    range: NSRange(location: position, length: lastCloser - position))
  guard open.location != NSNotFound else { return nil }
  let rest = NSRange(location: NSMaxRange(open), length: source.length - NSMaxRange(open))
  let close = source.range(of: "*/", options: .literal, range: rest)
  return NSRange(location: open.location, length: NSMaxRange(close) - open.location)
}
