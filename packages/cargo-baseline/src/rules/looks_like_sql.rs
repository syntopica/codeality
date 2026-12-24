use std::sync::LazyLock;

use regex::{Regex, RegexSet};

use crate::rules::compile_sql_pattern::compile_sql_pattern;
use crate::rules::compile_sql_set::compile_sql_set;
use crate::rules::sql_patterns::{ANY_CASE, CASED, CLAUSE, COLUMNS, COMMENT, LAID_OUT, SELECT};

static CASED_SQL: LazyLock<RegexSet> = LazyLock::new(|| compile_sql_set(CASED, false));
static ANY_CASE_SQL: LazyLock<RegexSet> = LazyLock::new(|| compile_sql_set(ANY_CASE, true));
static SELECT_SQL: LazyLock<Regex> = LazyLock::new(|| compile_sql_pattern(SELECT));
static COLUMN_LIST: LazyLock<Regex> = LazyLock::new(|| compile_sql_pattern(COLUMNS));
static SQL_CLAUSE: LazyLock<Regex> =
    LazyLock::new(|| compile_sql_pattern(&format!("(?i){CLAUSE}")));
static LAID_OUT_SQL: LazyLock<Regex> = LazyLock::new(|| compile_sql_pattern(LAID_OUT));
static SQL_COMMENT: LazyLock<Regex> = LazyLock::new(|| compile_sql_pattern(COMMENT));

/// Whether `text` is a SQL statement rather than prose about one.
///
/// "Delete from favorites" is a label and "DELETE FROM users" a statement, so
/// uppercase keywords are enough, and a statement in any other case has to
/// start the text and show a second sign of SQL, such as a clause.
pub(crate) fn looks_like_sql(text: &str) -> bool {
    let raw = SQL_COMMENT.replace_all(text, "\n");
    if LAID_OUT_SQL.is_match(&raw) {
        return true;
    }
    let normalised = raw.split_whitespace().collect::<Vec<_>>().join(" ");
    if CASED_SQL.is_match(&normalised) || ANY_CASE_SQL.is_match(&normalised) {
        return true;
    }
    SELECT_SQL
        .captures(&normalised)
        .is_some_and(|select| COLUMN_LIST.is_match(&select[1]) || SQL_CLAUSE.is_match(&normalised))
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use std::collections::BTreeMap;

    use super::looks_like_sql;

    #[test]
    fn tells_the_shared_sql_strings_from_the_prose() {
        let table: BTreeMap<String, Vec<String>> =
            serde_json::from_str(include_str!("../../tests/fixtures/sql_strings.json")).unwrap();
        let is_sql = |text: &&String| looks_like_sql(text);
        let missed: Vec<_> = table["sql"].iter().filter(|text| !is_sql(text)).collect();
        let prose: Vec<_> = table["prose"].iter().filter(is_sql).collect();
        assert_eq!(missed, Vec::<&String>::new());
        assert_eq!(prose, Vec::<&String>::new());
    }
}
