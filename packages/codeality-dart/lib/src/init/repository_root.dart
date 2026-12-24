import 'dart:io';

import 'package:path/path.dart' as p;

/// The first directory from [projectRoot] up that holds a `.git`, or
/// [projectRoot] itself outside a repository. Linked work trees and submodules
/// have a `.git` file. It does not ask git, which may be missing or refuse a
/// checkout of another owner: the workflow then went where GitHub never reads.
String repositoryRoot(String projectRoot) {
  var directory = projectRoot;
  while (true) {
    final git = p.join(directory, '.git');
    if (FileSystemEntity.typeSync(git) != FileSystemEntityType.notFound) {
      return directory;
    }
    final parent = p.dirname(directory);
    if (parent == directory) return projectRoot;
    directory = parent;
  }
}
