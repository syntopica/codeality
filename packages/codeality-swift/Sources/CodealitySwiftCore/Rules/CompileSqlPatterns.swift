import Foundation

/// Joins the patterns without a `<gap>` into two chains, and gives each other
/// one its own. Those that begin with `<start>` share it: repeated in every
/// branch of one alternation, it is tried again for each at every character.
func compileSqlPatterns(_ patterns: [String], _ options: NSRegularExpression.Options = [])
  -> [[NSRegularExpression]]
{
  let start = "<start>"
  let plain = patterns.filter { !$0.contains("<gap>") }
  let anchored = plain.filter { $0.hasPrefix(start) }.map { String($0.dropFirst(start.count)) }
  let joined = [
    plain.filter { !$0.hasPrefix(start) }.joined(separator: "|"),
    "\(start)(?:\(anchored.joined(separator: "|")))",
  ]
  return (joined + patterns.filter { $0.contains("<gap>") }).map { compileSqlChain($0, options) }
}
