import 'dart:convert';

import 'package:yaml/yaml.dart';

/// [value] as a YAML scalar on one line: plain when YAML reads that back as the
/// same text, else quoted. After `apps/x #2` plain, the job would run in
/// `apps/x`. A JSON string is a YAML double-quoted scalar.
String yamlScalar(String value) {
  try {
    if (loadYaml(value) == value) return value;
  } on YamlException {
    // Not a plain scalar, as `[x` or `*x`.
  }
  return jsonEncode(value);
}
