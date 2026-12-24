use regex::{RegexSet, RegexSetBuilder};

use crate::rules::sql_patterns::FRAGMENTS;

/// Compiles a table of `sql_patterns`, every `<word>` replaced by its fragment.
/// A fragment may use the ones below it, so the order is part of the table.
#[allow(clippy::unwrap_used)] // patterns are compile-time constants
pub(crate) fn compile_sql_set(patterns: &[&str], any_case: bool) -> RegexSet {
    let expanded = patterns.iter().map(|pattern| {
        FRAGMENTS
            .iter()
            .fold((*pattern).to_string(), |text, (name, fragment)| {
                text.replace(name, fragment)
            })
    });
    RegexSetBuilder::new(expanded)
        .case_insensitive(any_case)
        .build()
        .unwrap()
}
