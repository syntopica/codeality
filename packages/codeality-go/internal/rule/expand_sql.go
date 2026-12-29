package rule

import "strings"

// expandSQL replaces every <word> of a pattern by its fragment. A fragment
// may use the ones below it, so the order is part of the table.
func expandSQL(pattern string) string {
	fragments := [][2]string{
		{"<clause>", `(?:where|join|left|right|inner|cross|full|natural|group|order|limit|having|union)\b`},
		{"<insert>", `(?:insert(?: or [a-z]+| ignore)?|replace) into`},
		{"<INSERT>", `(?:INSERT(?: OR [A-Z]+| IGNORE)?|REPLACE) INTO`},
		{"<object>", `(?:<modifier> )*(?:table|index|view|trigger)`},
		{"<OBJECT>", `(?:<MODIFIER> )*(?:TABLE|INDEX|VIEW|TRIGGER)`},
		{"<modifier>", `(?:or replace|global|local|unique|temp|temporary|unlogged|virtual|materialized)`},
		{"<MODIFIER>", `(?:OR REPLACE|GLOBAL|LOCAL|UNIQUE|TEMP|TEMPORARY|UNLOGGED|VIRTUAL|MATERIALIZED)`},
		{"<tail>", `<list>(?: ?;$| <where>| <sort>| <rest>)`},
		{"<joined>", `<list> <join>`},
		{"<list>", `(?:, <name>)*<alias>`},
		{"<where>", `where (?:not )?(?:exists ?\(|\(*<name>(?: ?\([^()]*\))? ?<test>)`},
		{"<test>", `(?:=|!=|<>|[<>]=?(?: |<param>)|(?:not )?<match>|is (?:not )?null\b)`},
		{"<match>", `(?:in ?\(|i?like <param>|between <param>)`},
		{"<sort>", `(?:group|order) by <name>(?: asc| desc)?(?:$| ?[,;)]| limit| order by| having)`},
		{"<join>", `(?:(?:left|right|inner|outer|cross|full|natural) )*join <atom>`},
		{"<on>", ` (?:on \S+ ?=|using ?\()`},
		{"<call>", `(?:count|sum|avg|min|max|coalesce)\(`},
		{"<rest>", `(?:limit <param>|returning [\w*]|union (?:all )?select\b)`},
		{"<type>", `(?:<plain_type>\b|<word_type>(?: ?[,(]| (?:not null|null|primary|default|unique)\b))`},
		{"<plain_type>", `(?:int|integer|bigint|smallint|serial|bigserial|varchar|blob|bytea|numeric|boolean|jsonb?|uuid)`},
		{"<word_type>", `(?:text|char|real|float|double|decimal|bool|date|datetime|time|timestamp|timestamptz)`},
		{"<column>", `<name>(?:\([^()]*\))?(?: as <name>)?`},
		{"<start>", `(?:^|; ?|\bunion (?:all )?|\bexplain (?:query plan |analyze )?)\(?`},
		{"<alias>", `(?: as \w+| \w{1,2})?`},
		{"<param>", `[?:$@%\d\x27\x7b(]`},
		{"<snake>", `[a-z0-9.]*_[a-z0-9_.]*`},
		{"<name>", `<atom>+`},
		{"<atom>", `(?:\x22[^\x22]+\x22|\x60[^\x60]+\x60|\[\[?[^\[\]]+\]|\x7b\x7b?[^\x7b\x7d]*\x7d|[^\s\x22\x60\[\x7b;,()=&])`},
	}

	for _, fragment := range fragments {
		pattern = strings.ReplaceAll(pattern, fragment[0], fragment[1])
	}

	return pattern
}
