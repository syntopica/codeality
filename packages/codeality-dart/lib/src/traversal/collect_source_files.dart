import 'dart:io';

import 'package:path/path.dart' as p;

import '../config/dart_config.dart';
import 'list_root_files.dart';
import 'require_dart_files.dart';
import 'require_source_root.dart';
import 'root_files.dart';

/// Every `.dart` file the rules look at, sorted and project-relative. A root
/// that does not exist is reported through [warn]; only when no source root
/// exists, or no root holds a file, is it an error.
List<String> collectSourceFiles(
  String projectRoot,
  DartConfig config, {
  required void Function(String) warn,
}) {
  requireSourceRoot(projectRoot, config);
  final found = <RootFiles>[];
  void collect(String kind, List<String> roots) {
    for (final root in roots) {
      if (!Directory(p.join(projectRoot, root)).existsSync()) {
        warn('$kind root $root does not exist');
        continue;
      }
      final files = listRootFiles(
        projectRoot,
        root,
        respectGitignore: config.respectGitignore,
      );
      found.add(files);
      if (files.visible.isEmpty && files.hidden.isNotEmpty) {
        warn('git hides every Dart file under the $kind root $root');
      }
      for (final link in files.linkedDirectories) {
        warn('$link is a linked directory and was not checked');
      }
    }
  }

  collect('source', config.sourceRoots);
  collect('test', config.testRoots);
  requireDartFiles(config, found);
  return {for (final root in found) ...root.visible}.toList()..sort();
}
