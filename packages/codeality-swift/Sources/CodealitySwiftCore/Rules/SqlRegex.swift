import Foundation

/// [pattern] compiled by ICU, which reads it as the other tools' engines do and
/// is fast enough over a long string. The patterns are constants, so a failure
/// to compile is a defect.
func sqlRegex(_ pattern: String, _ options: NSRegularExpression.Options = [])
  -> NSRegularExpression
{
  try! NSRegularExpression(pattern: pattern, options: options)
}
