use quote::ToTokens;

use crate::config::BaselineConfig;
use crate::engine::cfg_test_line_ranges::cfg_test_line_ranges;
use crate::engine::code_lines::code_lines;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::engine::rule::Rule;
use crate::engine::severity::Severity;

pub struct MaxFileLines;

impl Rule for MaxFileLines {
    fn name(&self) -> &'static str {
        "max-file-lines"
    }

    fn check(&self, ctx: &FileContext, cfg: &BaselineConfig) -> Vec<Diagnostic> {
        // Inline `#[cfg(test)] mod { .. }` blocks are the file's own unit
        // tests. Rust keeps them beside the code they test, so counting them
        // charges production code for its tests. Whole test-scope files never
        // reach this rule at all - `run_rules` filters them out.
        let test_ranges = cfg_test_line_ranges(&ctx.ast);

        let code = code_lines(ctx.ast.to_token_stream());
        let count = ctx
            .source
            .lines()
            .zip(1..)
            .filter(|(text, number)| {
                // A blank line inside a string is still a blank line.
                !text.trim().is_empty()
                    && code.contains(number)
                    && !test_ranges.iter().any(|(a, b)| number >= a && number <= b)
            })
            .count();

        if count <= cfg.max_file_lines {
            return Vec::new();
        }

        vec![Diagnostic {
            path: ctx.path.clone(),
            line: 1,
            rule: self.name(),
            severity: Severity::Error,
            message: format!("file has {} code lines (max {})", count, cfg.max_file_lines),
        }]
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use crate::config::BaselineConfig;
    use crate::engine::file_context::FileContext;
    use crate::engine::rule::Rule;

    fn ctx(src: &str) -> FileContext {
        FileContext::parse(std::path::Path::new("src/x.rs"), src.into()).unwrap()
    }

    #[test]
    fn flags_file_over_limit() {
        let body = "fn a() {}\n".repeat(200);
        let cfg = BaselineConfig::default();
        let d = MaxFileLines.check(&ctx(&body), &cfg);
        assert_eq!(d.len(), 1);
        assert_eq!(d[0].rule, "max-file-lines");
    }

    #[test]
    fn blank_and_comment_lines_do_not_count() {
        let body = format!("{}{}", "// c\n\n".repeat(200), "fn a() {}\n");
        let cfg = BaselineConfig::default();
        assert!(MaxFileLines.check(&ctx(&body), &cfg).is_empty());
    }

    #[test]
    fn inline_cfg_test_module_does_not_count_against_the_budget() {
        let body = format!(
            "{}#[cfg(test)]\nmod tests {{\n{}}}\n",
            "fn a() {}\n".repeat(100),
            "    fn t() {}\n".repeat(100)
        );
        let cfg = BaselineConfig::default();
        assert!(MaxFileLines.check(&ctx(&body), &cfg).is_empty());
    }

    #[test]
    fn production_lines_still_count_when_a_test_module_is_present() {
        let body = format!(
            "{}#[cfg(test)]\nmod tests {{\n    fn t() {{}}\n}}\n",
            "fn a() {}\n".repeat(200)
        );
        let cfg = BaselineConfig::default();
        let d = MaxFileLines.check(&ctx(&body), &cfg);
        assert_eq!(d.len(), 1);
        assert_eq!(d[0].rule, "max-file-lines");
    }

    fn counts(src: &str) -> usize {
        let cfg = BaselineConfig {
            max_file_lines: 0,
            ..BaselineConfig::default()
        };
        MaxFileLines
            .check(&ctx(src), &cfg)
            .first()
            .map_or(0, |d| d.message.split(' ').nth(2).unwrap().parse().unwrap())
    }

    #[test]
    fn comment_markers_inside_a_string_do_not_open_a_comment() {
        let src = "fn a() {\n    let _ = \"\n/* glob\n\n// url\";\n    b();\n}\n";
        assert_eq!(counts(src), 6);
    }

    #[test]
    fn code_that_shares_a_line_with_a_comment_counts() {
        assert_eq!(
            counts("fn a() {\n    /* why */ b();\n/* x\n*/ c();\n}\n"),
            4
        );
    }

    #[test]
    fn comments_of_every_form_do_not_count() {
        let src = "//! crate\n/*! more\n/* nested */\ncrate */\n/// doc\n/** doc\n * doc\n */\n\
                   fn a() { // trailing\n    // plain\n    b(); /* open\n    close */\n}\n";
        assert_eq!(counts(src), 3);
    }

    #[test]
    fn attributes_and_macro_bodies_count() {
        let src = "#[doc = \"x\"]\nfn a() {\n    m! {\n        /// doc\n        x / y\n    }\n}\n";
        assert_eq!(counts(src), 6);
    }
}
