use regex::Regex;

/// Compiles one of the constants of `sql_patterns`.
#[allow(clippy::unwrap_used)] // pattern is a compile-time constant
pub(crate) fn compile_sql_pattern(pattern: &str) -> Regex {
    Regex::new(pattern).unwrap()
}
