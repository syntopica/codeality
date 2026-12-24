use syn::spanned::Spanned;

use crate::config::BaselineConfig;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::file_context::FileContext;
use crate::engine::has_async_command_argument::has_async_command_argument;
use crate::engine::has_tauri_command_attribute::has_tauri_command_attribute;
use crate::engine::is_cfg_test_item::is_cfg_test_item;
use crate::engine::rule::Rule;
use crate::engine::severity::Severity;
use crate::rules::has_allow_marker::has_allow_marker;
use crate::rules::production_items::production_items;

/// Opt-out marker, written above the command, see `has_allow_marker`.
const ALLOW_MARKER: &str = "baseline:allow sync-tauri-command";

pub struct SyncTauriCommand;

impl Rule for SyncTauriCommand {
    fn name(&self) -> &'static str {
        "sync-tauri-command"
    }

    fn check(&self, ctx: &FileContext, _cfg: &BaselineConfig) -> Vec<Diagnostic> {
        let lines: Vec<&str> = ctx.source.lines().collect();
        let mut diagnostics = Vec::new();

        for item in production_items(&ctx.ast.items) {
            let syn::Item::Fn(f) = item else { continue };
            if is_cfg_test_item(&f.attrs) || f.sig.asyncness.is_some() {
                continue;
            }
            if !has_tauri_command_attribute(&f.attrs) || has_async_command_argument(&f.attrs) {
                continue;
            }

            if has_allow_marker(f, &lines, ALLOW_MARKER) {
                continue;
            }

            diagnostics.push(Diagnostic {
                path: ctx.path.clone(),
                line: f.span().start().line,
                rule: self.name(),
                severity: Severity::Error,
                message: format!(
                    "#[tauri::command] on a sync fn - Tauri runs it on the main thread, so any \
                     disk, DB or network work inside freezes the UI. Make it `async` and move \
                     blocking work into `spawn_blocking`, or mark it `// {ALLOW_MARKER}` if it \
                     is genuinely in-memory."
                ),
            });
        }

        diagnostics
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use crate::engine::parse_dummy_file::parse_dummy_file;

    fn check(src: &str) -> usize {
        SyncTauriCommand
            .check(&parse_dummy_file(src), &BaselineConfig::default())
            .len()
    }

    #[test]
    fn sync_command_is_flagged() {
        assert_eq!(check("#[tauri::command]\npub fn greet() {}\n"), 1);
    }

    #[test]
    fn async_command_is_fine() {
        assert_eq!(check("#[tauri::command]\npub async fn greet() {}\n"), 0);
    }

    #[test]
    fn a_plain_sync_fn_is_not_a_command() {
        assert_eq!(check("pub fn greet() {}\n"), 0);
    }

    #[test]
    fn the_allow_marker_exempts_one_command() {
        assert_eq!(
            check("// baseline:allow sync-tauri-command\n#[tauri::command]\npub fn now() {}\n"),
            0
        );
    }

    #[test]
    fn the_marker_only_covers_the_command_below_it() {
        assert_eq!(
            check(
                "// baseline:allow sync-tauri-command\n#[tauri::command]\npub fn a() {}\n\n#[tauri::command]\npub fn b() {}\n"
            ),
            1
        );
    }

    #[test]
    fn commands_in_a_cfg_test_module_are_ignored() {
        assert_eq!(
            check("#[cfg(test)]\nmod tests {\n    #[tauri::command]\n    pub fn a() {}\n}\n"),
            0
        );
    }

    #[test]
    fn the_async_argument_is_as_good_as_an_async_fn() {
        assert_eq!(check("#[tauri::command(async)]\npub fn greet() {}\n"), 0);
        assert_eq!(
            check("#[tauri::command(rename_all = \"snake_case\", async)]\npub fn greet() {}\n"),
            0
        );
    }

    #[test]
    fn other_arguments_leave_a_sync_command_flagged() {
        assert_eq!(
            check("#[tauri::command(rename_all = \"async\")]\npub fn greet() {}\n"),
            1
        );
    }

    #[test]
    fn a_command_in_an_inline_module_is_flagged() {
        let command = "#[tauri::command]\npub fn load() {}";
        assert_eq!(check(&format!("mod commands {{ {command} }}\n")), 1);
        assert_eq!(check(&format!("mod a {{ mod b {{ {command} }} }}\n")), 1);
        assert_eq!(
            check(&format!(
                "mod a {{ #[cfg(test)] mod tests {{ {command} }} }}\n"
            )),
            0
        );
        assert_eq!(
            check(&format!(
                "mod a {{\n    // {ALLOW_MARKER}\n    {command}\n}}\n"
            )),
            0
        );
    }

    #[test]
    fn the_marker_may_stand_between_the_doc_comment_and_the_command() {
        let marker = format!("// {ALLOW_MARKER}");
        for source in [
            format!("/// Doc.\n{marker}\n#[tauri::command]\npub fn now() {{}}\n"),
            format!("/** Doc.\n */\n#[inline]\n{marker}\n#[tauri::command]\npub fn now() {{}}\n"),
            format!("#[tauri::command]\n{marker}: in memory\npub fn now() {{}}\n"),
        ] {
            assert_eq!(check(&source), 0, "{source}");
            let next = format!("{source}#[tauri::command]\npub fn next() {{}}\n");
            assert_eq!(check(&next), 1, "{next}");
        }
    }

    #[test]
    fn a_marker_in_a_doc_comment_or_a_string_is_text() {
        for attribute in [
            format!("/// Doc.\n/// {ALLOW_MARKER}"),
            format!("/** Doc.\n// {ALLOW_MARKER}\n*/"),
            format!("#[doc = \"\n// {ALLOW_MARKER}\n\"]"),
        ] {
            let source = format!("{attribute}\n#[tauri::command]\npub fn now() {{}}\n");
            assert_eq!(check(&source), 1, "{source}");
        }
        let body = format!("#[tauri::command]\npub fn now() {{\n    // {ALLOW_MARKER}\n}}\n");
        assert_eq!(check(&body), 1);
    }
}
