/// The namespace an item's name lives in. A build can hold a type and a
/// function of the same name, but never two of either.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Namespace {
    Type,
    Value,
    Macro,
}

impl Namespace {
    pub const fn of(item: &syn::Item) -> Self {
        match item {
            syn::Item::Fn(_) => Self::Value,
            syn::Item::Macro(_) => Self::Macro,
            _ => Self::Type,
        }
    }
}
