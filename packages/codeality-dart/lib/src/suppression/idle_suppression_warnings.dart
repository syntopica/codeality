import '../parsing/source_file.dart';
import 'file_level_rules.dart';
import 'suppression.dart';

/// One warning for each inline ignore among [suppressions] that names a
/// file-level rule: it covers nothing, and a finding beside an ignore would
/// otherwise look like a defect.
List<String> idleSuppressionWarnings(
  SourceFile file,
  List<Suppression> suppressions,
) {
  final codes = {for (final rule in fileLevelRules) rule.code};
  return [
    for (final Suppression(:code, :line) in suppressions)
      if (line != null && codes.contains(code))
        [
          '${file.path}:$line: ignore[$code] covers nothing,',
          '$code is about the whole file; use',
          '`// codeality-dart: ignore-file[$code] reason: ...`',
        ].join(' '),
  ];
}
