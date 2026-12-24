import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:yaml/yaml.dart';

import 'config_error.dart';

/// The document in [file], or null when the file is missing or empty. Text
/// that is not YAML is a [ConfigError] that names the file.
Object? loadYamlFile(File file) {
  if (!file.existsSync()) return null;
  try {
    return loadYaml(file.readAsStringSync());
  } on YamlException catch (error) {
    throw ConfigError(
      '${p.basename(file.path)} is not valid YAML: ${error.message}',
    );
  }
}
