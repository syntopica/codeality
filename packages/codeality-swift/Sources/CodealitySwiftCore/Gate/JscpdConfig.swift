/// The jscpd configuration for a Swift project. It names every file to compare
/// and has no ignore globs: jscpd matches those against absolute paths, so a
/// checkout below a directory called `build` would compare nothing.
func jscpdConfig(_ config: SwiftConfig, files: [String], outputDirectory: String) -> [String: Any] {
  [
    "minTokens": config.duplicatesMinTokens ?? JscpdDefaults.minTokens,
    "format": ["swift"],
    "path": files,
    // `check` reads gitignored files too.
    "noGitignore": true,
    // Absolute names, made project-relative by parseJscpdReport: jscpd
    // otherwise names files relative to the settings file.
    "absolute": true,
    "reporters": ["json"],
    "output": outputDirectory,
    "silent": true,
  ]
}
