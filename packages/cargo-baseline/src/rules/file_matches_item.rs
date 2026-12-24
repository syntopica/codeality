use super::to_snake_case::to_snake_case;
use crate::config::BaselineConfig;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::engine::is_binary_root::is_binary_root;
use crate::engine::is_cfg_test_item::is_cfg_test_item;
use crate::engine::named_item::named_item;
use crate::engine::rule::Rule;
use crate::engine::severity::Severity;

pub struct FileMatchesItem;

impl Rule for FileMatchesItem {
    fn name(&self) -> &'static str {
        "file-matches-item"
    }

    fn check(&self, ctx: &FileContext, _cfg: &BaselineConfig) -> Vec<Diagnostic> {
        // Get file stem (without .rs extension)
        let stem = ctx.path.file_stem().and_then(|s| s.to_str()).unwrap_or("");

        // Skip special files
        if matches!(stem, "mod" | "lib" | "main" | "build") {
            return Vec::new();
        }

        // The manifest names the root of a target (`[lib] path = "src/core.rs"`),
        // and the file name of a binary is the name of the command it builds.
        if ctx.is_crate_root || is_binary_root(&ctx.path, &ctx.ast) {
            return Vec::new();
        }

        // Check for grab-bag stems
        if matches!(stem, "utils" | "helpers" | "misc" | "common") {
            return vec![Diagnostic {
                path: ctx.path.clone(),
                line: 1,
                rule: self.name(),
                severity: Severity::Error,
                message: format!(
                    "grab-bag file name `{stem}.rs` - name files after their single unit"
                ),
            }];
        }

        // Find the FIRST unit (same kinds as one_primary_unit.rs, skipping cfg(test))
        let mut first_unit: Option<(String, usize)> = None;
        for item in &ctx.ast.items {
            let Some((name, attrs, span)) = named_item(item) else {
                continue;
            };

            // Skip cfg(test) items
            if is_cfg_test_item(attrs) {
                continue;
            }

            first_unit = Some((name, span.start().line));
            break;
        }

        // If no unit found, return empty (pure re-export or const-only)
        let Some((unit_name, line)) = first_unit else {
            return Vec::new();
        };

        // Check if the snake_case of unit name matches the stem
        let expected_snake = to_snake_case(&unit_name);
        if expected_snake != stem {
            return vec![Diagnostic {
                path: ctx.path.clone(),
                line,
                rule: self.name(),
                severity: Severity::Error,
                message: format!(
                    "file `{stem}.rs` does not match its primary item `{unit_name}` (expected `{expected_snake}.rs`)"
                ),
            }];
        }

        Vec::new()
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use std::path::Path;

    fn check(path: &str, src: &str) -> Vec<Diagnostic> {
        let ctx = FileContext::parse(Path::new(path), src.into()).unwrap();
        FileMatchesItem.check(&ctx, &BaselineConfig::default())
    }

    #[test]
    fn grab_bag_utils_flagged() {
        let src = "pub fn helper() {}";
        let d = check("src/utils.rs", src);
        assert_eq!(d.len(), 1);
        assert!(d[0].message.contains("grab-bag"));
    }

    #[test]
    fn matching_struct_passes() {
        let src = "pub struct UserRepository;";
        let d = check("src/user_repository.rs", src);
        assert!(d.is_empty());
    }

    #[test]
    fn mismatched_struct_flagged() {
        let src = "pub struct SqliteStore;";
        let d = check("src/store.rs", src);
        assert_eq!(d.len(), 1);
        assert!(d[0].message.contains("sqlite_store.rs"));
    }

    #[test]
    fn unnamed_macro_first_item_is_skipped() {
        let src = "some_macro! { x } pub struct UserRepository;";
        let d = check("src/user_repository.rs", src);
        assert!(d.is_empty());
    }

    #[test]
    fn only_unnamed_macro_no_diagnostic() {
        let src = "some_macro! { x }";
        let d = check("src/anything.rs", src);
        assert!(d.is_empty());
    }

    #[test]
    fn binary_named_by_its_file_passes() {
        assert!(check("src/bin/migrate.rs", "fn main() {}").is_empty());
        assert!(check("src/bin/utils.rs", "struct Args; fn main() {}").is_empty());
        assert!(check("src/bin/migrate/main.rs", "fn main() {}").is_empty());
    }

    #[test]
    fn module_beside_a_binary_is_still_checked() {
        let d = check("src/bin/migrate/step.rs", "pub struct Plan;");
        assert_eq!(d.len(), 1);
        assert!(d[0].message.contains("plan.rs"));
    }

    #[test]
    fn raw_identifier_is_compared_without_its_prefix() {
        assert!(check("src/match.rs", "pub fn r#match() {}").is_empty());
        let d = check("src/other.rs", "pub fn r#match() {}");
        assert_eq!(d.len(), 1);
        assert!(d[0].message.contains("(expected `match.rs`)"));
    }
}
