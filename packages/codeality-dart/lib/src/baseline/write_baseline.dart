import 'dart:convert';

import 'package:path/path.dart' as p;

import '../package_version.dart';
import 'baseline_file.dart';
import 'replace_file.dart';

/// Write [baseline] with sorted keys so the file diffs cleanly. The previous one
/// stays whole when the write fails.
void writeBaseline(String projectRoot, BaselineFile baseline) {
  final sections = {
    for (final name in baseline.sections.keys.toList()..sort())
      name: {
        for (final fingerprint
            in baseline.sections[name]!.keys.toList()..sort())
          fingerprint: baseline.sections[name]![fingerprint],
      },
  };
  final document = {
    'schema_version': baseline.schemaVersion,
    'tool_version': packageVersion,
    'sections': sections,
  };
  replaceFile(
    p.join(projectRoot, BaselineFile.fileName),
    '${const JsonEncoder.withIndent('  ').convert(document)}\n',
  );
}
