import Foundation

/// Replaces every `<word>` by its fragment and splits at every `<gap>`.
func compileSqlChain(_ pattern: String, _ options: NSRegularExpression.Options = [])
  -> [NSRegularExpression]
{
  sqlFragments.reduce(pattern) { $0.replacingOccurrences(of: $1.name, with: $1.pattern) }
    .components(separatedBy: "<gap>")
    .map { sqlRegex($0, options) }
}
