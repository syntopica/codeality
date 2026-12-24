/// What one configured root holds, as project-relative POSIX paths.
final class RootFiles {
  const RootFiles({
    required this.visible,
    required this.hidden,
    required this.linkedDirectories,
  });

  /// The `.dart` files to check.
  final List<String> visible;

  /// The `.dart` files git ignores.
  final List<String> hidden;

  /// The links to directories, which are not followed.
  final List<String> linkedDirectories;
}
