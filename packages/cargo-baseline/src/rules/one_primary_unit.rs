use std::collections::HashSet;

use crate::config::BaselineConfig;
use crate::engine::diagnostic::Diagnostic;
use crate::engine::diagnostics_for_lines::diagnostics_for_lines;
use crate::engine::file_context::FileContext;
use crate::engine::is_binary_root::is_binary_root;
use crate::engine::is_cfg_test_item::is_cfg_test_item;
use crate::engine::named_item::named_item;
use crate::engine::namespace::Namespace;
use crate::engine::rule::Rule;
use crate::engine::severity::Severity;

pub struct OnePrimaryUnit;

impl Rule for OnePrimaryUnit {
    fn name(&self) -> &'static str {
        "one-primary-unit"
    }

    fn check(&self, ctx: &FileContext, _cfg: &BaselineConfig) -> Vec<Diagnostic> {
        let stem = ctx.path.file_name().and_then(|s| s.to_str()).unwrap_or("");
        if matches!(stem, "mod.rs" | "lib.rs" | "main.rs" | "build.rs") {
            return Vec::new();
        }
        // A binary's crate root is a main.rs under another name.
        if is_binary_root(&ctx.path, &ctx.ast) {
            return Vec::new();
        }
        let mut units: Vec<(String, usize)> = Vec::new();
        // The names of the units that exist only under some cfg.
        let mut conditional: HashSet<(Namespace, String)> = HashSet::new();
        for item in &ctx.ast.items {
            let Some((name, attrs, span)) = named_item(item) else {
                continue;
            };
            if is_cfg_test_item(attrs) {
                continue;
            }
            // `#[cfg(unix)] fn open` and `#[cfg(windows)] fn open` are one item:
            // two of a name only compile when no build has both.
            if attrs.iter().any(|a| a.path().is_ident("cfg"))
                && !conditional.insert((Namespace::of(item), name.clone()))
            {
                continue;
            }
            units.push((name, span.start().line));
        }
        diagnostics_for_lines(
            &ctx.path,
            self.name(),
            Severity::Error,
            units.iter().skip(1).map(|(name, line)| {
                (
                    *line,
                    format!(
                        "extra unit `{name}` - one primary item per file; extract to its own file"
                    ),
                )
            }),
        )
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use crate::config::BaselineConfig;
    use crate::engine::parse_dummy_file::parse_dummy_file;
    use crate::engine::rule::Rule;

    #[test]
    fn struct_plus_impls_is_one_unit() {
        let src = "pub struct A; impl A { pub fn f(&self) {} } impl std::fmt::Debug for A { fn fmt(&self, _: &mut std::fmt::Formatter<'_>) -> std::fmt::Result { Ok(()) } }";
        let ctx = parse_dummy_file(src);
        assert!(
            OnePrimaryUnit
                .check(&ctx, &BaselineConfig::default())
                .is_empty()
        );
    }

    #[test]
    fn private_helper_fn_is_flagged() {
        let src = "pub fn main_thing() {} fn helper() {}";
        let ctx = parse_dummy_file(src);
        let d = OnePrimaryUnit.check(&ctx, &BaselineConfig::default());
        assert_eq!(d.len(), 1);
        assert!(d[0].message.contains("helper"));
    }

    #[test]
    fn cfg_test_mod_is_exempt() {
        let src = "pub fn a() {} #[cfg(test)] mod tests { fn b() {} }";
        let ctx = parse_dummy_file(src);
        assert!(
            OnePrimaryUnit
                .check(&ctx, &BaselineConfig::default())
                .is_empty()
        );
    }

    fn extra_units(src: &str) -> Vec<String> {
        OnePrimaryUnit
            .check(&parse_dummy_file(src), &BaselineConfig::default())
            .into_iter()
            .map(|d| d.message.split('`').nth(1).unwrap().to_owned())
            .collect()
    }

    #[test]
    fn platform_variants_of_one_item_are_one_unit() {
        assert!(
            extra_units("#[cfg(unix)] pub fn open() {} #[cfg(windows)] pub fn open() {}")
                .is_empty()
        );
        assert!(
            extra_units("#[cfg(unix)] pub struct Handle; #[cfg(windows)] pub type Handle = u32;")
                .is_empty()
        );
    }

    #[test]
    fn second_name_beside_platform_variants_is_flagged_once() {
        let src = "#[cfg(unix)] pub fn open() {} #[cfg(windows)] pub fn open() {} \
                   #[cfg(unix)] fn helper() {} #[cfg(windows)] fn helper() {}";
        assert_eq!(extra_units(src), ["helper"]);
    }

    #[test]
    fn same_name_without_cfg_or_of_another_kind_is_flagged() {
        assert_eq!(
            extra_units("#[cfg(unix)] pub struct Open; #[cfg(unix)] pub fn Open() {}"),
            ["Open"]
        );
        assert_eq!(
            extra_units("#[cfg(unix)] pub fn open() {} pub fn open() {}"),
            ["open"]
        );
    }

    #[test]
    fn unnamed_macro_invocations_are_not_units() {
        let src = "pub struct Counter; thread_local! { static N: u8 = 0; } impl_x!(Counter);";
        assert!(extra_units(src).is_empty());
    }

    #[test]
    fn named_macro_is_a_unit() {
        let src = "pub struct Counter; macro_rules! count { () => {} }";
        assert_eq!(extra_units(src), ["count"]);
    }

    #[test]
    fn crate_root_of_a_binary_is_exempt_like_main_rs() {
        let check = |path: &str, src: &str| {
            let ctx = FileContext::parse(std::path::Path::new(path), src.into()).unwrap();
            OnePrimaryUnit.check(&ctx, &BaselineConfig::default()).len()
        };
        assert_eq!(check("src/bin/x.rs", "struct Args; fn main() {}"), 0);
        assert_eq!(check("src/bin/x/step.rs", "struct Args; fn step() {}"), 1);
    }
}
