/// Whether [path] is one of the normalised [targets] or lies under one. No
/// targets, or the project root itself, means everything is in scope.
bool isWithinAny(String path, List<String> targets) =>
    targets.isEmpty ||
    targets.any(
      (target) =>
          target == '.' || path == target || path.startsWith('$target/'),
    );
