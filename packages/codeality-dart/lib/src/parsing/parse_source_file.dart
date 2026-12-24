import 'dart:io';

import 'package:analyzer/dart/analysis/utilities.dart';
import 'package:path/path.dart' as p;

import '../config/dart_config.dart';
import '../roles/assign_module_role.dart';
import 'read_source_text.dart';
import 'source_file.dart';

/// Parse [path] syntactically. Nothing is resolved: the rules never need
/// types, and the consumer's packages are not available to a global tool.
SourceFile parseSourceFile(String projectRoot, String path, DartConfig config) {
  final source = readSourceText(File(p.join(projectRoot, path)));
  var text = source.text;
  if (text.startsWith('﻿')) text = text.substring(1);
  final result = parseString(content: text, throwIfDiagnostics: false);
  return SourceFile(
    path: path,
    text: text,
    isUtf8: source.isUtf8,
    unit: result.unit,
    lineInfo: result.lineInfo,
    role: assignModuleRole(path, result.unit, text, config),
    parseErrors: result.errors,
  );
}
