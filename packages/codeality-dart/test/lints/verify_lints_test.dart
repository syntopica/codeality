import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:test/test.dart';

/// Lives here because codeality_lints has no Dart code or test dependency.
void main() {
  late Directory copy;

  setUp(() {
    copy = Directory.systemTemp.createTempSync('cd-lints-');
    for (final file in [
      'lib/analysis_options.yaml',
      'lib/flutter.yaml',
      'tool/verify_lints.sh',
    ]) {
      final target = File(p.join(copy.path, file));
      target.parent.createSync(recursive: true);
      File(p.join('..', 'codeality-dart-lints', file)).copySync(target.path);
    }
  });
  tearDown(() => copy.deleteSync(recursive: true));

  ProcessResult verify() =>
      Process.runSync('bash', [p.join(copy.path, 'tool', 'verify_lints.sh')]);

  // Dart 3.7 removed package_api_docs.
  for (final rule in ['no_such_lint_at_all', 'package_api_docs']) {
    for (final set in ['analysis_options.yaml', 'flutter.yaml']) {
      test('verify_lints.sh refuses $rule in $set', () {
        File(p.join(copy.path, 'lib', set))
            .writeAsStringSync('    - $rule\n', mode: FileMode.append);
        final result = verify();
        expect(result.exitCode, 1);
        expect(result.stderr, allOf(contains(set), contains(rule)));
      }, tags: ['integration']);
    }
  }

  test('every rule of the published sets is known', () {
    // The copy has no fixtures, so the script stops after the sets.
    final result = verify();
    expect(result.stdout, contains('analysis_options.yaml: every rule is'));
    expect(result.stdout, contains('flutter.yaml: every rule is known'));
  }, tags: ['integration']);
}
