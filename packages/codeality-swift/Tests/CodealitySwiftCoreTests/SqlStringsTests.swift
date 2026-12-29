// codeality-swift: ignore-file[BSW005] reason: SQL samples are the input under test.
import Foundation
import Testing

@testable import CodealitySwiftCore

/// The table every codeality tool is tested with.
@Suite struct SqlStringsTests {
  static func strings(_ list: String) throws -> [String] {
    let url = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
      .appendingPathComponent("sql_strings.json")
    let table = try JSONDecoder().decode([String: [String]].self, from: Data(contentsOf: url))
    return try #require(table[list])
  }

  @Test(arguments: try strings("sql"))
  func aStatementIsSql(_ text: String) {
    #expect(looksLikeSql(text))
  }

  @Test(arguments: try strings("prose"))
  func proseWithSqlWordsIsNotSql(_ text: String) {
    #expect(!looksLikeSql(text))
  }

  @Test(arguments: [
    "var a={b:function(c){return d.from(c).select(e)}};select x from y where;",
    "select ", "SELECT ", "UPDATE a ", "; select a from b join c ", "; insert into a ( ",
    "; select [a ", "; select a, ", "=( select ", "/* ", "b=\"image/* \";", "é /* ",
  ])
  func aLongHostileStringIsReadQuickly(_ unit: String) {
    let filler = String(repeating: unit, count: 200_000 / unit.utf16.count + 1)
    let text = "a=\"*/*\";" + filler.prefix(200_000)
    let started = Date()
    _ = looksLikeSql(text)
    // The margin over an idle machine is for a loaded CI runner.
    #expect(Date().timeIntervalSince(started) < 5)
  }
}
