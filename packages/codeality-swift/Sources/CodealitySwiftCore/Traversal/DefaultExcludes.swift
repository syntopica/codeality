/// Directory names never walked, at any depth: build output and dependency
/// checkouts. Hidden directories are skipped as well.
let defaultExcludes: Set<String> = ["Carthage", "DerivedData", "node_modules", "Pods"]
