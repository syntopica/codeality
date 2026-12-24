import 'dart:io';

import 'package:path/path.dart' as p;

import '../gate/resolved_path.dart';

/// Whether [directory] or a parent holds a `.git`, which is a file in a
/// linked work tree and in a submodule. It needs no git, so a project outside
/// any repository is checked without one.
bool isInGitWorkTree(String directory) {
  var current = resolvedPath(directory);
  while (true) {
    if (FileSystemEntity.typeSync(p.join(current, '.git')) !=
        FileSystemEntityType.notFound) {
      return true;
    }
    final parent = p.dirname(current);
    if (parent == current) return false;
    current = parent;
  }
}
