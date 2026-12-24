use syn::visit::Visit;

use crate::engine::is_cfg_test_item::is_cfg_test_item;
use crate::rules::looks_like_sql::looks_like_sql;
use crate::rules::sql_macro_lines::sql_macro_lines;

pub(crate) struct SqlVisitor {
    pub(crate) hits: Vec<usize>,
}

impl<'ast> Visit<'ast> for SqlVisitor {
    fn visit_lit_str(&mut self, lit: &'ast syn::LitStr) {
        if looks_like_sql(&lit.value()) {
            self.hits.push(lit.span().start().line);
        }
    }

    /// A doc comment is a `#[doc = "..."]` attribute: prose, not a query.
    fn visit_attribute(&mut self, attribute: &'ast syn::Attribute) {
        if !attribute.path().is_ident("doc") {
            syn::visit::visit_attribute(self, attribute);
        }
    }

    fn visit_item_mod(&mut self, m: &'ast syn::ItemMod) {
        if is_cfg_test_item(&m.attrs) {
            return;
        }
        syn::visit::visit_item_mod(self, m);
    }

    fn visit_macro(&mut self, node: &'ast syn::Macro) {
        let name = node.path.segments.last().map(|part| part.ident.to_string());
        let arguments = node.tokens.clone();
        self.hits
            .extend(sql_macro_lines(&name.unwrap_or_default(), arguments));
        syn::visit::visit_macro(self, node);
    }
}
