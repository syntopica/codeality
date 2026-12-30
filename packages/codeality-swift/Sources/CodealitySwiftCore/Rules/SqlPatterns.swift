/// The patterns behind `looksLikeSql`, the same text in every codeality tool.
/// A `<word>` stands for the fragment of that name. A `<gap>` is any run of
/// text: what follows it is searched on its own, so a long string costs one
/// pass. A change here belongs in the other tools as well, with a new row in
/// sql_strings.json.
enum SqlPatterns {
  /// Statements matched with their case: uppercase keywords, or a list of
  /// columns after a lowercase verb.
  static let cased: [String] = [
    #"\b<INSERT> \S"#,
    #"\bUPDATE (?:OR [A-Z]+ |ONLY )?<name>(?: (?:AS |as )?\w+)? SET\b"#,
    #"\bUPDATE .<gap> SET <name> ?="#,
    #"\bDELETE FROM \S"#,
    #"\b(?:CREATE|ALTER|DROP) <OBJECT> \S"#,
    #"\bTRUNCATE TABLE \S"#,
    #"^(?:<INSERT>|DELETE FROM|(?:CREATE|ALTER|DROP) <OBJECT>|TRUNCATE TABLE)$"#,
    #"<start>(?:select|SELECT) (?:distinct )?<column>(?:, ?<column>)+ from <name><alias>(?:$| ?[;,)])"#,
    #"<start>(?:select|SELECT) (?:distinct )?<column>(?:, ?<column>)+ from <name><alias> <clause>"#,
  ]

  /// Statements matched in any case, so each asks for more than its verb.
  static let anyCase: [String] = [
    #"<start>select .<gap> from <name><tail>"#,
    #"<start>select .<gap> from <name><joined><gap><on>"#,
    #"\bselect (?:distinct |all )?(?:[^\s,]+\.)?\* from \S"#,
    #"\bselect (?:distinct |all )?(?:[^\s,]+\.)?\*,.<gap> from \S"#,
    #"\bselect <call><gap> from \S"#,
    #"\bselect <gap>[ (]<call><gap> from \S"#,
    #"<start>(?:select [\w.]+|delete) from <snake> ?;?$"#,
    #"<start>select <snake> from <name> ?;?$"#,
    #"(?:\bin|\bexists|=|\bfrom|\bjoin) ?\( ?select .<gap> from \S"#,
    #"\bwith (?:recursive )?<name> ?(?:\([^()]*\) )?as (?:(?:not )?materialized )?\( ?(?:select|insert|update|delete|values|with)\b"#,
    #"<start><insert> <name><alias> ?\([^()]*\) ?(?:values|select)\b"#,
    #"<start><insert> <name><alias> (?:values ?<param>|default values|set <name> ?=)"#,
    #"<start><insert> <name><alias> select .<gap> from \S"#,
    #"<start>update (?:or [a-z]+ |only )?<name><alias> set <name> ?="#,
    #"<start>delete from (?:only )?<name><tail>"#,
    #"<start>delete from (?:only )?<name><joined><gap><on>"#,
    #"<start>(?:create|alter|drop) <object> (?:concurrently )?if (?:not )?exists <name>"#,
    #"<start>create (?:<modifier> )*table <name> ?\( ?<name> <type>"#,
    #"<start>create (?:<modifier> )*(?:table|view) <name> as \(?(?:select|with)\b"#,
    #"<start>create virtual table <name> using \w+ ?\("#,
    #"<start>create (?:unique )?index (?:concurrently )?<name> on <name> ?(?:\(|using )"#,
    #"<start>create (?:<modifier> )*trigger <name> (?:before|after|instead of) (?:insert|update|delete)\b"#,
    #"<start>alter table (?:only )?<name> (?:add|drop|alter|rename|modify|change) (?:column|constraint|to)\b"#,
    #"<start>alter table (?:only )?<name> (?:enable|disable|force) row level security"#,
    #"<start>(?:(?:create|alter|drop) <object>|truncate table) (?:<snake> ?;?$|<name>(?: cascade)? ?;$)"#,
  ]

  /// An uppercase SELECT ... FROM, with the columns between the two parts.
  static let select = #"\bSELECT .<gap> FROM(?:$|[ (])"#

  /// Text between SELECT and FROM that names columns: a list, a call or one
  /// item.
  static let columns = #"[*,(|]|^(?:DISTINCT |ALL )?\S+(?: (?:AS|as) \S+)?$|^CASE "#

  /// A clause that backs up an uppercase SELECT whose columns do not read as
  /// such.
  static let clause = #"\b(?:where|join|group by|order by|having|limit|union|returning)\b"#

  /// A lowercase select whose FROM starts a line of its own, matched on raw
  /// text.
  static let laidOut = #"(?:^|\n)[^\S\n]*select\s+(?:distinct\s+)?[^\s,]+[^\S\n]*\n\s*from\s+\S"#

  /// A line comment. `stripSqlComments` finds block comments on its own.
  static let lineComment = #"(?:^|\n)[^\S\n]*--[^\n]*"#
}
