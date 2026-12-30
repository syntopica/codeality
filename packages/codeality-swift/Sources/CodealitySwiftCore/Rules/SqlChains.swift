import Foundation

/// The patterns of `SqlPatterns`, compiled once: the rule reads every literal of
/// a project.
enum SqlChains {
  static let statements =
    compileSqlPatterns(SqlPatterns.cased)
    + compileSqlPatterns(SqlPatterns.anyCase, .caseInsensitive)
  static let select = compileSqlChain(SqlPatterns.select)
  static let columns = sqlRegex(SqlPatterns.columns)
  static let clause = sqlRegex(SqlPatterns.clause, .caseInsensitive)
  static let laidOut = sqlRegex(SqlPatterns.laidOut)
  static let lineComment = sqlRegex(SqlPatterns.lineComment)
}
