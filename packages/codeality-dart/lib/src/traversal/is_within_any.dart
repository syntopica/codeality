/// Whether [path] is one of the normalised [targets] or lies under one. The
/// project root itself holds every path.
bool isWithinAny(String path, List<String> targets) => targets.any(
  (target) => target == '.' || path == target || path.startsWith('$target/'),
);
