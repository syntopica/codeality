use syn::spanned::Spanned;

use crate::config::BaselineConfig;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::engine::has_tauri_command_attribute::has_tauri_command_attribute;
use crate::engine::is_cfg_test_item::is_cfg_test_item;
use crate::engine::rule::Rule;
use crate::engine::severity::Severity;
use crate::rules::production_items::production_items;

pub struct TauriCommandPlacement;

impl Rule for TauriCommandPlacement {
    fn name(&self) -> &'static str {
        "tauri-command-placement"
    }

    fn check(&self, ctx: &FileContext, _cfg: &BaselineConfig) -> Vec<Diagnostic> {
        // Only below the crate's own `src`: a crate may itself live in a
        // directory named `commands`, and the path holds it or not depending on
        // where the check was started.
        let parts: Vec<_> = ctx.path.iter().collect();
        let source = parts.iter().rposition(|part| *part == "src").unwrap_or(0);
        if parts.iter().skip(source).any(|part| *part == "commands") {
            return Vec::new();
        }

        let mut diagnostics = Vec::new();

        for item in production_items(&ctx.ast.items) {
            if let syn::Item::Fn(f) = item {
                if is_cfg_test_item(&f.attrs) {
                    continue;
                }

                if has_tauri_command_attribute(&f.attrs) {
                    diagnostics.push(Diagnostic {
                        path: ctx.path.clone(),
                        line: f.span().start().line,
                        rule: self.name(),
                        severity: Severity::Error,
                        message: "#[tauri::command] outside commands/ - one command per file under commands/, thin wrapper delegating to domain fn".into(),
                    });
                }
            }
        }

        diagnostics
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use crate::config::BaselineConfig;
    use crate::engine::file_context::FileContext;
    use crate::engine::rule::Rule;

    fn check(path: &str, src: &str) -> usize {
        let ctx = FileContext::parse(std::path::Path::new(path), src.into()).unwrap();
        TauriCommandPlacement
            .check(&ctx, &BaselineConfig::default())
            .len()
    }

    #[test]
    fn command_outside_commands_dir_flagged() {
        assert_eq!(
            check("src/lib.rs", "#[tauri::command] pub fn greet() {}"),
            1
        );
    }

    #[test]
    fn command_inside_commands_dir_ok() {
        assert_eq!(
            check(
                "src/commands/greet.rs",
                "#[tauri::command] pub fn greet() {}"
            ),
            0
        );
    }

    #[test]
    fn a_directory_above_the_crate_is_not_its_commands_dir() {
        let command = "#[tauri::command] pub fn greet() {}";
        for path in ["src/a.rs", "x/commands/app/src/a.rs"] {
            assert_eq!(check(path, command), 1, "{path}");
        }
        assert_eq!(check("x/commands/app/src/commands/a.rs", command), 0);
        assert_eq!(check("app/commands/a.rs", command), 0);
    }

    #[test]
    fn an_inline_module_is_not_the_commands_dir() {
        let command = "#[tauri::command] pub fn greet() {}";
        let inline = format!("mod commands {{ {command} }}");
        assert_eq!(check("src/main.rs", &inline), 1);
        assert_eq!(check("src/commands/a.rs", &inline), 0);
        let tests = format!("#[cfg(test)] mod tests {{ {command} }}");
        assert_eq!(check("src/main.rs", &tests), 0);
    }
}
