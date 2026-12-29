/// The two suppression comment forms, matching codeality-py's. The marker opens
/// its comment, so prose that quotes one silences nothing.
enum SuppressionPatterns {
  static var inline: Regex<(Substring, code: Substring)> {
    #/^\/\/+\s*codeality-swift:\s*ignore\[(?<code>[A-Z]{3}\d{3})\]/#
  }

  static var fileWide: Regex<(Substring, code: Substring)> {
    #/^\/\/+\s*codeality-swift:\s*ignore-file\[(?<code>[A-Z]{3}\d{3})\]\s*reason:\s*\S/#
  }
}
