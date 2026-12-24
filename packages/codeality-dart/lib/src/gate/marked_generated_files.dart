import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;

import '../config/dart_config.dart';
import '../roles/has_generated_marker.dart';
import '../traversal/collect_source_files.dart';

/// The project-relative files whose header says that a tool wrote them. The
/// rules skip them, and their clones cannot be fixed by hand. No name tells
/// them apart, so each file is read.
List<String> markedGeneratedFiles(String projectRoot, DartConfig config) => [
  for (final path in collectSourceFiles(projectRoot, config, warn: (_) {}))
    if (hasGeneratedMarker(
      utf8.decode(
        File(p.join(projectRoot, path)).readAsBytesSync(),
        allowMalformed: true,
      ),
    ))
      path,
];
