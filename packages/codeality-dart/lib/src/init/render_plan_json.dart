import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;

import 'planned_file.dart';

/// One planned file as a JSON line, its path relative to [projectRoot] with
/// `/` separators.
String renderPlanJson(PlannedFile planned, String projectRoot) {
  // The workflow's path is already resolved; macOS temp and home paths are
  // symlinks.
  final root = Directory(projectRoot).resolveSymbolicLinksSync();
  final path = p.isWithin(projectRoot, planned.path)
      ? p.relative(planned.path, from: projectRoot)
      : p.relative(planned.path, from: root);
  return jsonEncode({
    'path': p.posix.joinAll(p.split(path)),
    'disposition': planned.disposition.name,
    'detail': planned.detail,
    'content': planned.content,
  });
}
