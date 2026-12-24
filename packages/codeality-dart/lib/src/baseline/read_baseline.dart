import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;

import '../config/config_error.dart';
import '../parsing/decode_utf8.dart';
import '../parsing/read_bytes.dart';
import 'baseline_file.dart';
import 'read_section.dart';

/// The project's recorded debt, or null when none is recorded.
BaselineFile? readBaseline(String projectRoot) {
  final file = File(p.join(projectRoot, BaselineFile.fileName));
  if (!file.existsSync()) return null;
  final text = decodeUtf8(readBytes(file));
  if (text == null) {
    throw const ConfigError('${BaselineFile.fileName} is not valid UTF-8');
  }
  final Object? document;
  try {
    document = jsonDecode(text);
  } on FormatException catch (error) {
    throw ConfigError(
      '${BaselineFile.fileName} is not valid JSON: ${error.message}',
    );
  }
  if (document is! Map<String, Object?>) {
    throw const ConfigError('${BaselineFile.fileName} must be a JSON object');
  }
  final version = document['schema_version'];
  if (version != BaselineFile.currentSchemaVersion) {
    throw ConfigError(
      '${BaselineFile.fileName} has schema_version $version; this release '
      'reads schema_version ${BaselineFile.currentSchemaVersion}',
    );
  }
  final sections = document['sections'];
  if (sections is! Map<String, Object?>) {
    throw const ConfigError(
      '${BaselineFile.fileName} has no "sections" object',
    );
  }
  final toolVersion = document['tool_version'] ?? '';
  if (toolVersion is! String) {
    throw ConfigError(
      '${BaselineFile.fileName}: "tool_version" must be a string, '
      'got $toolVersion',
    );
  }
  return BaselineFile(
    toolVersion: toolVersion,
    sections: {
      for (final MapEntry(:key, :value) in sections.entries)
        key: readSection(key, value),
    },
  );
}
