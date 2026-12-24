use std::path::Path;

/// The packages of `Cargo.lock`, each with the names it depends on; empty
/// without a readable one. Only the lockfile knows that a crate from a registry
/// stands between a member and a crate the workspace patched.
pub fn locked_packages(root: &Path) -> Vec<(String, Vec<String>)> {
    let lock: toml::Table = std::fs::read_to_string(root.join("Cargo.lock"))
        .ok()
        .and_then(|text| toml::from_str(&text).ok())
        .unwrap_or_default();
    let packages = lock.get("package").and_then(toml::Value::as_array);
    packages
        .into_iter()
        .flatten()
        .filter_map(|package| {
            let dependencies = package.get("dependencies").and_then(toml::Value::as_array);
            // An entry is "name", "name version" or "name version (source)".
            let names = dependencies
                .into_iter()
                .flatten()
                .filter_map(|entry| entry.as_str()?.split(' ').next())
                .map(str::to_owned)
                .collect();
            Some((package.get("name")?.as_str()?.to_owned(), names))
        })
        .collect()
}
