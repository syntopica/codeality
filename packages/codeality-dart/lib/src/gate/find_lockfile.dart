import 'dart:io';

import 'package:path/path.dart' as p;

import '../config/load_yaml_file.dart';
import '../roles/matches_any_glob.dart';
import 'resolved_path.dart';

/// The `pubspec.lock` that pins the package at [projectRoot], or null when no
/// workspace claims it. pub writes a single lock file for a workspace, next to
/// the pubspec of its root, and a member may itself list more members.
File? findLockfile(String projectRoot) {
  var member = resolvedPath(projectRoot);
  var pubspec = loadYamlFile(File(p.join(member, 'pubspec.yaml')));
  var directory = member;
  while (pubspec is Map && pubspec['resolution'] == 'workspace') {
    final parent = p.dirname(directory);
    if (parent == directory) return null;
    directory = parent;
    final candidate = File(p.join(directory, 'pubspec.yaml'));
    if (!candidate.existsSync()) continue;
    final document = loadYamlFile(candidate);
    final members = document is Map ? document['workspace'] : null;
    if (members is! List) continue;
    final path = p.posix.joinAll(p.split(p.relative(member, from: directory)));
    final globs = [for (final entry in members) p.posix.normalize('$entry')];
    if (!matchesAnyGlob(path, globs)) continue;
    member = directory;
    pubspec = document;
  }
  return File(p.join(member, 'pubspec.lock'));
}
