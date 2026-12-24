import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:yaml/yaml.dart';

import '../parsing/decode_utf8.dart';
import '../parsing/read_bytes.dart';
import 'config_error.dart';

/// The document in [file], or null when the file is missing or empty. Text
/// that is not YAML, or not UTF-8, is a [ConfigError] that names the file.
Object? loadYamlFile(File file) {
  if (!file.existsSync()) return null;
  final name = p.basename(file.path);
  final text = decodeUtf8(readBytes(file));
  if (text == null) throw ConfigError('$name is not valid UTF-8');
  try {
    return loadYaml(text);
  } on YamlException catch (error) {
    throw ConfigError('$name is not valid YAML: ${error.message}');
  }
}
