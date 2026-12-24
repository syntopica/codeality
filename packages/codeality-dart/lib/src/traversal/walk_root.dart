import 'dart:io';

import 'package:path/path.dart' as p;

import 'default_excludes.dart';
import 'project_root_excludes.dart';

/// Project-relative POSIX paths of the `.dart` files under [root], skipping
/// excluded directories and any directory that is its own pubspec project. A
/// link to a file is read like a file. A link to a directory is only reported
/// through [onLinkedDirectory]: following it could loop, or read files twice.
Iterable<String> walkRoot(
  String projectRoot,
  String root, {
  required void Function(String) onLinkedDirectory,
}) sync* {
  final directory = Directory(p.join(projectRoot, root));
  final entries = directory.listSync(followLinks: false)
    ..sort((a, b) => a.path.compareTo(b.path));
  for (final entry in entries) {
    final name = p.basename(entry.path);
    final path = p.posix.normalize(p.posix.join(root, name));
    // Follows links; a broken one is not found and drops out.
    final type = FileSystemEntity.typeSync(entry.path);
    if (type == FileSystemEntityType.directory) {
      if (defaultExcludes.contains(name)) continue;
      if (p.equals(directory.path, projectRoot) &&
          projectRootExcludes.contains(name)) {
        continue;
      }
      if (File(p.join(entry.path, 'pubspec.yaml')).existsSync()) continue;
      if (entry is Link) {
        onLinkedDirectory(path);
      } else {
        yield* walkRoot(
          projectRoot,
          path,
          onLinkedDirectory: onLinkedDirectory,
        );
      }
    } else if (type == FileSystemEntityType.file && name.endsWith('.dart')) {
      yield path;
    }
  }
}
