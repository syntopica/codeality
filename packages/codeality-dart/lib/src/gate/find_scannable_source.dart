import 'dart:io';

import 'package:path/path.dart' as p;

import '../assets/jscpd_defaults.dart';
import '../config/dart_config.dart';
import '../parsing/read_source_text.dart';
import '../roles/matches_any_glob.dart';
import '../traversal/collect_source_files.dart';
import 'count_tokens.dart';
import 'duplicates_ignore_globs.dart';

/// A source file jscpd must have analysed, or null when there is none. jscpd
/// leaves out files shorter than its minimum clone or over 1 MB, and counts
/// tokens its own way, so only a file well inside both limits proves that the
/// scan missed it. [except] lists the files the scan was told to leave out.
String? findScannableSource(
  String projectRoot,
  DartConfig config, {
  List<String> except = const [],
}) {
  final ignored = duplicatesIgnoreGlobs(config);
  // Twice jscpd's smallest clone: 5 lines and the configured tokens.
  const minLines = 10;
  const maxBytes = 900000;
  final minTokens = config.duplicatesMinTokens ?? JscpdDefaults.minTokens;
  for (final path in collectSourceFiles(projectRoot, config, warn: (_) {})) {
    if (except.contains(path)) continue;
    // `**/build/**` also covers a top-level `build/`, which Glob reads as
    // needing a parent.
    if (matchesAnyGlob(path, ignored) || matchesAnyGlob('./$path', ignored)) {
      continue;
    }
    final file = File(p.join(projectRoot, path));
    if (file.lengthSync() > maxBytes) continue;
    final text = readSourceText(file).text;
    if ('\n'.allMatches(text).length >= minLines &&
        countTokens(text) >= 2 * minTokens) {
      return path;
    }
  }
  return null;
}
