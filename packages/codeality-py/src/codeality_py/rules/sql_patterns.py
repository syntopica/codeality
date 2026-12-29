"""The patterns behind looks_like_sql, the same text in every codeality tool.

A <word> stands for the fragment of that name. A
<gap> is any run of text: Python and Dart search what follows it on its own, so a long
string costs one pass, and Go and Rust, which do not backtrack, write it as `.*?`. A change here belongs in the
other tools as well, with a new row in sql_strings.json.
"""

SQL_FRAGMENTS: tuple[tuple[str, str], ...] = (
    (
        "<clause>",
        r"(?:where|join|left|right|inner|cross|full|natural|group|order|limit|having|union)\b",
    ),
    ("<insert>", r"(?:insert(?: or [a-z]+| ignore)?|replace) into"),
    ("<INSERT>", r"(?:INSERT(?: OR [A-Z]+| IGNORE)?|REPLACE) INTO"),
    ("<object>", r"(?:<modifier> )*(?:table|index|view|trigger)"),
    ("<OBJECT>", r"(?:<MODIFIER> )*(?:TABLE|INDEX|VIEW|TRIGGER)"),
    (
        "<modifier>",
        r"(?:or replace|global|local|unique|temp|temporary|unlogged|virtual|materialized)",
    ),
    (
        "<MODIFIER>",
        r"(?:OR REPLACE|GLOBAL|LOCAL|UNIQUE|TEMP|TEMPORARY|UNLOGGED|VIRTUAL|MATERIALIZED)",
    ),
    ("<tail>", r"<list>(?: ?;$| <where>| <sort>| <rest>)"),
    ("<joined>", r"<list> <join>"),
    ("<list>", r"(?:, <name>)*<alias>"),
    ("<where>", r"where (?:not )?(?:exists ?\(|\(*<name>(?: ?\([^()]*\))? ?<test>)"),
    ("<test>", r"(?:=|!=|<>|[<>]=?(?: |<param>)|(?:not )?<match>|is (?:not )?null\b)"),
    ("<match>", r"(?:in ?\(|i?like <param>|between <param>)"),
    ("<sort>", r"(?:group|order) by <name>(?: asc| desc)?(?:$| ?[,;)]| limit| order by| having)"),
    ("<join>", r"(?:(?:left|right|inner|outer|cross|full|natural) )*join <atom>"),
    ("<on>", r" (?:on \S+ ?=|using ?\()"),
    ("<call>", r"(?:count|sum|avg|min|max|coalesce)\("),
    ("<rest>", r"(?:limit <param>|returning [\w*]|union (?:all )?select\b)"),
    (
        "<type>",
        r"(?:<plain_type>\b|<word_type>(?: ?[,(]| (?:not null|null|primary|default|unique)\b))",
    ),
    (
        "<plain_type>",
        r"(?:int|integer|bigint|smallint|serial|bigserial|varchar|blob|bytea|numeric|boolean"
        r"|jsonb?|uuid)",
    ),
    (
        "<word_type>",
        r"(?:text|char|real|float|double|decimal|bool|date|datetime|time|timestamp|timestamptz)",
    ),
    ("<column>", r"<name>(?:\([^()]*\))?(?: as <name>)?"),
    ("<start>", r"(?:^|; ?|\bunion (?:all )?|\bexplain (?:query plan |analyze )?)\(?"),
    ("<alias>", r"(?: as \w+| \w{1,2})?"),
    ("<param>", r"[?:$@%\d\x27\x7b(]"),
    ("<snake>", r"[a-z0-9.]*_[a-z0-9_.]*"),
    ("<name>", r"<atom>+"),
    (
        "<atom>",
        r"(?:\x22[^\x22]+\x22|\x60[^\x60]+\x60|\[\[?[^\[\]]+\]|\x7b\x7b?[^\x7b\x7d]*\x7d"
        r"|[^\s\x22\x60\[\x7b;,()=&])",
    ),
)

# Statements matched with their case: uppercase keywords, or a list of columns after a
# lowercase verb. "Select photos, videos from gallery" is a label.
CASED_SQL: tuple[str, ...] = (
    r"\b<INSERT> \S",
    r"\bUPDATE (?:OR [A-Z]+ |ONLY )?<name>(?: (?:AS |as )?\w+)? SET\b",
    r"\bUPDATE .<gap> SET <name> ?=",
    r"\bDELETE FROM \S",
    r"\b(?:CREATE|ALTER|DROP) <OBJECT> \S",
    r"\bTRUNCATE TABLE \S",
    r"^(?:<INSERT>|DELETE FROM|(?:CREATE|ALTER|DROP) <OBJECT>|TRUNCATE TABLE)$",
    (
        r"<start>(?:select|SELECT) (?:distinct )?<column>(?:, ?<column>"
        r")+ from <name><alias>(?:$| ?[;,)])"
    ),
    (
        r"<start>(?:select|SELECT) (?:distinct )?<column>(?:, ?<column>"
        r")+ from <name><alias> <clause>"
    ),
)

# Statements matched in any case, so each asks for more than its verb: a clause, a
# placeholder, a column type, a snake_case name or a closing semicolon.
ANY_CASE_SQL: tuple[str, ...] = (
    r"<start>select .<gap> from <name><tail>",
    r"<start>select .<gap> from <name><joined><gap><on>",
    r"\bselect (?:distinct |all )?(?:[^\s,]+\.)?\* from \S",
    r"\bselect (?:distinct |all )?(?:[^\s,]+\.)?\*,.<gap> from \S",
    r"\bselect <call><gap> from \S",
    r"\bselect <gap>[ (]<call><gap> from \S",
    r"<start>(?:select [\w.]+|delete) from <snake> ?;?$",
    r"<start>select <snake> from <name> ?;?$",
    r"(?:\bin|\bexists|=|\bfrom|\bjoin) ?\( ?select .<gap> from \S",
    (
        r"\bwith (?:recursive )?<name> ?(?:\([^()]*\) )?as (?:(?:not )?materialized "
        r")?\( ?(?:select|insert|update|delete|values|with)\b"
    ),
    r"<start><insert> <name><alias> ?\([^()]*\) ?(?:values|select)\b",
    r"<start><insert> <name><alias> (?:values ?<param>|default values|set <name> ?=)",
    r"<start><insert> <name><alias> select .<gap> from \S",
    r"<start>update (?:or [a-z]+ |only )?<name><alias> set <name> ?=",
    r"<start>delete from (?:only )?<name><tail>",
    r"<start>delete from (?:only )?<name><joined><gap><on>",
    r"<start>(?:create|alter|drop) <object> (?:concurrently )?if (?:not )?exists <name>",
    r"<start>create (?:<modifier> )*table <name> ?\( ?<name> <type>",
    r"<start>create (?:<modifier> )*(?:table|view) <name> as \(?(?:select|with)\b",
    r"<start>create virtual table <name> using \w+ ?\(",
    r"<start>create (?:unique )?index (?:concurrently )?<name> on <name> ?(?:\(|using )",
    (
        r"<start>create (?:<modifier> )*trigger <name> (?:before|after|instead of"
        r") (?:insert|update|delete)\b"
    ),
    (
        r"<start>alter table (?:only )?<name> (?:add|drop|alter|rename|modify|change"
        r") (?:column|constraint|to)\b"
    ),
    r"<start>alter table (?:only )?<name> (?:enable|disable|force) row level security",
    (
        r"<start>(?:(?:create|alter|drop) <object>|truncate table) (?:<snake> ?;?$"
        r"|<name>(?: cascade)? ?;$)"
    ),
)

# An uppercase SELECT ... FROM, with the text between the two captured.
SQL_SELECT = r"\bSELECT .<gap> FROM(?:$|[ (])"

# Text between SELECT and FROM that names columns: a list, a call or one item.
SQL_COLUMNS = r"[*,(|]|^(?:DISTINCT |ALL )?\S+(?: (?:AS|as) \S+)?$|^CASE "

# A clause that backs up an uppercase SELECT whose columns do not read as such.
SQL_CLAUSE = r"\b(?:where|join|group by|order by|having|limit|union|returning)\b"

# A lowercase select whose FROM starts a line of its own, matched on raw text.
SQL_LAID_OUT = r"(?:^|\n)[^\S\n]*select\s+(?:distinct\s+)?[^\s,]+[^\S\n]*\n\s*from\s+\S"

# SQL comments, which would hide the start of a statement.
SQL_COMMENT = r"/\*[\s\S]*?\*/|(?:^|\n)[^\S\n]*--[^\n]*"
