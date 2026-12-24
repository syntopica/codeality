// codeality-dart: ignore-file[BDT006] reason: SQL samples under test

import 'package:codeality_dart/src/engine/check_project.dart';
import 'package:codeality_dart/src/model/rule_code.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  String fingerprintOf(String text) {
    project.file('lib/a.dart', text);
    return checkProject(project.root, project.loaded).findings
        .singleWhere((finding) => finding.code == RuleCode.bdt006)
        .fingerprint;
  }

  const recorded = """
const a = '''
SELECT id, name
FROM songs
WHERE id = 1
''';
""";

  test('a query on one line keeps the fingerprint of older releases', () {
    expect(
      fingerprintOf("const a = 'DELETE FROM users';\n"),
      'fa2f33dda5c05b41',
    );
  });

  test('another query between the same quotes is new', () {
    final before = fingerprintOf(recorded);
    for (final (from, to) in [
      ('SELECT id, name\nFROM songs\nWHERE', 'DELETE FROM songs WHERE'),
      ('id = 1', 'id = 2'),
    ]) {
      expect(
        fingerprintOf(recorded.replaceFirst(from, to)),
        isNot(before),
        reason: to,
      );
    }
  });

  test('indenting or moving the query keeps it known', () {
    final before = fingerprintOf(recorded);
    expect(
      fingerprintOf(
        recorded
            .replaceFirst('FROM', '    FROM')
            .replaceFirst('WHERE', '\tWHERE'),
      ),
      before,
    );
    expect(fingerprintOf('\n// moved\n$recorded'), before);
    expect(fingerprintOf(recorded.replaceAll('\n', '\r\n')), before);
  });

  test('adjacent strings over lines count as one query', () {
    const adjacent = "const a =\n    'SELECT id '\n    'FROM songs';\n";
    expect(
      fingerprintOf(adjacent.replaceFirst('songs', 'users')),
      isNot(fingerprintOf(adjacent)),
    );
  });
}
