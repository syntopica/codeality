/// [text] split on `\n` only, so each line of a CRLF file keeps its `\r`
/// and joining the lines gives the same bytes back.
func rawLines(_ text: String) -> [String] {
  text.utf8.split(separator: UInt8(ascii: "\n"), omittingEmptySubsequences: false)
    .map { String(decoding: $0, as: UTF8.self) }
}
