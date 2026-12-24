/// Every rule `disabled_rules` can name. `parse-error` is not one: a file that
/// does not parse was not checked at all, so it cannot be waved through.
pub const RULE_NAMES: [&str; 9] = [
    "max-file-lines",
    "one-primary-unit",
    "no-inline-sql",
    "max-trait-methods",
    "barrel-only-mod",
    "tauri-command-placement",
    "sync-tauri-command",
    "file-matches-item",
    "lints-inheritance",
];
