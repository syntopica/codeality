import 'package:path/path.dart' as p;

import 'git_visible_files.dart';
import 'root_files.dart';
import 'walk_root.dart';

/// The `.dart` files under [root], told apart by whether git ignores them
/// when [respectGitignore] is set.
RootFiles listRootFiles(
  String projectRoot,
  String root, {
  required bool respectGitignore,
}) {
  final listed = respectGitignore
      ? gitVisibleFiles(p.join(projectRoot, root))
            ?.map((path) => p.posix.normalize(p.posix.join(root, path)))
            .toSet()
      : null;
  bool isVisible(String path) => listed == null || listed.contains(path);
  final links = <String>[];
  final files = walkRoot(
    projectRoot,
    root,
    onLinkedDirectory: links.add,
  ).toList();
  return RootFiles(
    visible: files.where(isVisible).toList(),
    hidden: files.where((path) => !isVisible(path)).toList(),
    linkedDirectories: links.where(isVisible).toList(),
  );
}
