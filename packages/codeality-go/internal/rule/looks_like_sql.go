package rule

import (
	"regexp"
	"slices"
	"strings"
)

// The patterns behind looksLikeSQL, the same text in every codeality tool. A
// <word> stands for the fragment of that name. A change here belongs in the
// other tools as well, with a new row in sql_strings.json.
var (
	// sqlCased holds statements matched with their case: uppercase keywords,
	// or a list of columns after a lowercase verb. "Select photos, videos from
	// gallery" is a label.
	sqlCased = compileSQL("",
		`\b<INSERT> \S`,
		`\bUPDATE (?:OR [A-Z]+ |ONLY )?<name>(?: (?:AS |as )?\w+)? SET\b`,
		`\bUPDATE .+? SET <name> ?=`,
		`\bDELETE FROM \S`,
		`\b(?:CREATE|ALTER|DROP) <OBJECT> \S`,
		`\bTRUNCATE TABLE \S`,
		`^(?:<INSERT>|DELETE FROM|(?:CREATE|ALTER|DROP) <OBJECT>|TRUNCATE TABLE)$`,
		`<start>(?:select|SELECT) (?:distinct )?<column>(?:, ?<column>)+ from <name><alias>(?:$| ?[;,)])`,
		`<start>(?:select|SELECT) (?:distinct )?<column>(?:, ?<column>)+ from <name><alias> <clause>`,
	)

	// sqlAnyCase holds statements matched in any case, so each asks for more
	// than its verb: a clause, a placeholder, a column type, a snake_case name
	// or a closing semicolon.
	sqlAnyCase = compileSQL("(?i)",
		`<start>select .+? from <name><tail>`,
		`<start>select .+? from <name><joined>.*?<on>`,
		`\bselect (?:distinct |all )?(?:[^\s,]+\.)?\* from \S`,
		`\bselect (?:distinct |all )?(?:[^\s,]+\.)?\*,.+? from \S`,
		`\bselect <call>.*? from \S`,
		`\bselect .*?[ (]<call>.*? from \S`,
		`<start>(?:select [\w.]+|delete) from <snake> ?;?$`,
		`<start>select <snake> from <name> ?;?$`,
		`(?:\bin|\bexists|=|\bfrom|\bjoin) ?\( ?select .+? from \S`,
		`\bwith (?:recursive )?<name> ?(?:\([^()]*\) )?as (?:(?:not )?materialized )?\( ?(?:select|insert|update|delete|values|with)\b`,
		`<start><insert> <name><alias> ?\([^()]*\) ?(?:values|select)\b`,
		`<start><insert> <name><alias> (?:values ?<param>|default values|set <name> ?=)`,
		`<start><insert> <name><alias> select .+? from \S`,
		`<start>update (?:or [a-z]+ |only )?<name><alias> set <name> ?=`,
		`<start>delete from (?:only )?<name><tail>`,
		`<start>delete from (?:only )?<name><joined>.*?<on>`,
		`<start>(?:create|alter|drop) <object> (?:concurrently )?if (?:not )?exists <name>`,
		`<start>create (?:<modifier> )*table <name> ?\( ?<name> <type>`,
		`<start>create (?:<modifier> )*(?:table|view) <name> as \(?(?:select|with)\b`,
		`<start>create virtual table <name> using \w+ ?\(`,
		`<start>create (?:unique )?index (?:concurrently )?<name> on <name> ?(?:\(|using )`,
		`<start>create (?:<modifier> )*trigger <name> (?:before|after|instead of) (?:insert|update|delete)\b`,
		`<start>alter table (?:only )?<name> (?:add|drop|alter|rename|modify|change) (?:column|constraint|to)\b`,
		`<start>alter table (?:only )?<name> (?:enable|disable|force) row level security`,
		`<start>(?:(?:create|alter|drop) <object>|truncate table) (?:<snake> ?;?$|<name>(?: cascade)? ?;$)`,
	)

	// sqlSelect matches an uppercase SELECT ... FROM, with the text between the two captured.
	sqlSelect = regexp.MustCompile(`\bSELECT (.+?) FROM(?:$|[ (])`)

	// sqlColumns matches text between SELECT and FROM that names columns: a list, a call or one item.
	sqlColumns = regexp.MustCompile(`[*,(|]|^(?:DISTINCT |ALL )?\S+(?: (?:AS|as) \S+)?$|^CASE `)

	// sqlClause matches a clause that backs up an uppercase SELECT whose columns do not read as such.
	sqlClause = regexp.MustCompile(`(?i)\b(?:where|join|group by|order by|having|limit|union|returning)\b`)

	// sqlLaidOut matches a lowercase select whose FROM starts a line of its own, matched on raw text.
	sqlLaidOut = regexp.MustCompile(`(?:^|\n)[^\S\n]*select\s+(?:distinct\s+)?[^\s,]+[^\S\n]*\n\s*from\s+\S`)

	// sqlComment matches SQL comments, which would hide the start of a statement.
	sqlComment = regexp.MustCompile(`/\*[\s\S]*?\*/|(?:^|\n)[^\S\n]*--[^\n]*`)
)

// looksLikeSQL reports whether text is a SQL statement rather than prose
// about one. "Delete from favorites" is a label and "DELETE FROM users" a
// statement, so uppercase keywords are enough, and a statement in any other
// case has to start the text and show a second sign of SQL, such as a clause.
func looksLikeSQL(text string) bool {
	raw := sqlComment.ReplaceAllString(text, "\n")
	if sqlLaidOut.MatchString(raw) {
		return true
	}

	normalised := strings.Join(strings.Fields(raw), " ")
	matches := func(shape *regexp.Regexp) bool { return shape.MatchString(normalised) }
	if slices.ContainsFunc(sqlCased, matches) || slices.ContainsFunc(sqlAnyCase, matches) {
		return true
	}

	match := sqlSelect.FindStringSubmatch(normalised)
	if match == nil {
		return false
	}

	return sqlColumns.MatchString(match[1]) || sqlClause.MatchString(normalised)
}
