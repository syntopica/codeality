import Foundation

/// The range of every part of [chain], each searched from where the last one
/// ended, or nil when one of them has none. One pass per part, where a lazy gap
/// inside one expression would scan to the end again from every head.
func searchSqlChain(_ chain: [NSRegularExpression], _ text: String) -> [NSRange]? {
  let length = text.utf16.count
  var ranges: [NSRange] = []
  for part in chain {
    let from = ranges.last.map(NSMaxRange) ?? 0
    // Bounds that are not anchoring, so that `^` stays the start of the text.
    guard
      let match = part.firstMatch(
        in: text, options: [.withTransparentBounds, .withoutAnchoringBounds],
        range: NSRange(location: from, length: length - from))
    else { return nil }
    ranges.append(match.range)
  }
  return ranges
}
