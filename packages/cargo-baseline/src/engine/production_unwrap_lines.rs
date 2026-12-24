use std::collections::HashSet;
use std::path::PathBuf;

use quote::ToTokens;

use crate::engine::cfg_test_line_ranges::cfg_test_line_ranges;
use crate::engine::file_context::FileContext;
use crate::engine::is_test_scope_file::is_test_scope_file;
use crate::engine::unwrap_call_lines::unwrap_call_lines;

/// Line numbers of every `.unwrap()` / `.expect(` call that is *not* test code,
/// one entry per call.
///
/// A panic in a test is the assertion, not a defect, so counting them is what
/// made the crate's own `unwrap-density` tip report a number it could not act
/// on. Whole test-scope files drop out, and inside a production file the
/// inline `#[cfg(test)] mod` ranges do too - the same asymmetry
/// `max-file-lines` already corrects.
pub fn production_unwrap_lines(
    ctx: &FileContext,
    declared_test_scope: &HashSet<PathBuf>,
) -> Vec<usize> {
    if is_test_scope_file(ctx, declared_test_scope) {
        return Vec::new();
    }
    let test_ranges = cfg_test_line_ranges(&ctx.ast);
    unwrap_call_lines(ctx.ast.to_token_stream())
        .into_iter()
        .filter(|line| !test_ranges.iter().any(|(a, b)| line >= a && line <= b))
        .collect()
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn production_unwrap_lines(ctx: &FileContext) -> Vec<usize> {
        super::production_unwrap_lines(ctx, &HashSet::new())
    }
    use crate::engine::parse_file_ctx::parse_file_ctx;

    #[test]
    fn reports_one_entry_per_call_with_its_line() {
        let ctx = parse_file_ctx(
            "src/a.rs",
            "fn a() {\n    x.unwrap();\n    y.expect(\"y\");\n}\n",
        );
        assert_eq!(production_unwrap_lines(&ctx), vec![2, 3]);
    }

    #[test]
    fn counts_repeated_calls_on_one_line() {
        let ctx = parse_file_ctx("src/a.rs", "fn a() { x.unwrap().y.unwrap(); }\n");
        assert_eq!(production_unwrap_lines(&ctx), vec![1, 1]);
    }

    #[test]
    fn skips_inline_cfg_test_modules() {
        let ctx = parse_file_ctx(
            "src/a.rs",
            "fn a() { x.unwrap(); }\n#[cfg(test)]\nmod tests {\n    fn t() { y.unwrap(); }\n}\n",
        );
        assert_eq!(production_unwrap_lines(&ctx), vec![1]);
    }

    #[test]
    fn skips_comment_lines() {
        let ctx = parse_file_ctx(
            "src/a.rs",
            "// calls .unwrap() here\nfn a() { x.unwrap(); }\n",
        );
        assert_eq!(production_unwrap_lines(&ctx), vec![2]);
    }

    #[test]
    fn skips_whole_test_scope_files() {
        let ctx = parse_file_ctx("src/db/tests/mod.rs", "fn t() { x.unwrap(); }\n");
        assert!(production_unwrap_lines(&ctx).is_empty());
    }

    #[test]
    fn skips_comments_and_strings_of_every_form() {
        let ctx = parse_file_ctx(
            "src/a.rs",
            "/*! Docs\n/* nested */ x.unwrap();\n*/\n/** y.unwrap() */\nfn a() {\n    \
             b(); // z.unwrap()\n    c(\".unwrap()\"); /* z.expect(\"z\") */\n}\n",
        );
        assert!(production_unwrap_lines(&ctx).is_empty());
    }

    #[test]
    fn counts_code_that_shares_a_line_with_a_comment() {
        let ctx = parse_file_ctx(
            "src/a.rs",
            "fn a() {\n    /* why */ x.unwrap();\n    b(\"/*\");\n    y.unwrap();\n}\n",
        );
        assert_eq!(production_unwrap_lines(&ctx), vec![2, 4]);
    }

    #[test]
    fn counts_calls_inside_macros_and_across_lines() {
        let ctx = parse_file_ctx(
            "src/a.rs",
            "fn a() {\n    println!(\"{}\", x.unwrap());\n    y\n        .expect(\n            \
             \"y\",\n        );\n    z.unwrap_or(1);\n}\n",
        );
        assert_eq!(production_unwrap_lines(&ctx), vec![2, 4]);
    }
}
