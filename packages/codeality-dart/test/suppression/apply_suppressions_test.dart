// codeality-dart: ignore-file[BDT006] reason: SQL samples under test

import 'package:codeality_dart/src/engine/check_source_file.dart';
import 'package:codeality_dart/src/model/rule_code.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  List<RuleCode> codes(String path, String text) => [
    for (final finding in checkSourceFile(
      project.file(path, text),
      project.loaded,
    ))
      finding.code,
  ];

  test('an inline suppression covers its own line only', () {
    const text = '''
const a = 'DELETE FROM users'; // codeality-dart: ignore[BDT006]
const b = 'DELETE FROM songs';
''';
    final found = checkSourceFile(
      project.file('lib/q.dart', text),
      project.loaded,
    ).where((f) => f.code == RuleCode.bdt006).toList();
    expect(found.single.location.line, 2);
  });

  test('an inline suppression may close a multi-line string', () {
    List<int> sqlLines(String text) => [
      for (final finding in checkSourceFile(
        project.file('lib/q.dart', text),
        project.loaded,
      ))
        if (finding.code == RuleCode.bdt006) finding.location.line,
    ];
    const ignore = '// codeality-dart: ignore[BDT006]';
    const query = "'''\nSELECT id\nFROM users\n'''";
    expect(sqlLines('final q = $query;\n'), [1]);
    expect(sqlLines('final q = $query; $ignore\n'), isEmpty);
    expect(
      sqlLines("final q =\n'SELECT id '\n'FROM users'; $ignore\n"),
      isEmpty,
    );
    expect(
      sqlLines(
        "final q = 'SELECT id ' $ignore\n'FROM users ' // in between\n"
        "'WHERE id = 1';\n",
      ),
      isEmpty,
    );
    expect(
      sqlLines(
        "final q = 'SELECT id '\n'FROM users ' $ignore\n'WHERE id = 1';\n",
      ),
      [1],
      reason: 'a line between the first and the last covers nothing',
    );
    expect(sqlLines('final q = $query; $ignore\nfinal r = $query;\n'), [
      5,
    ], reason: 'another query is still reported');
  });

  test('a comment closing a string or a class covers no other rule', () {
    const ignoreName = '// codeality-dart: ignore[BDT002]';
    const text = "final q = '''\nSELECT id\nFROM users\n'''; $ignoreName\n";
    expect(
      codes('lib/x.dart', text),
      containsAll([RuleCode.bdt002, RuleCode.bdt006]),
    );
    expect(
      codes('lib/x.dart', 'class A {\n} $ignoreName\n'),
      contains(RuleCode.bdt002),
    );
  });

  test('a file-wide suppression needs a reason', () {
    const withReason =
        '// codeality-dart: ignore-file[BDT006] reason: SQL samples under test\n'
        "const a = 'DELETE FROM users';\n";
    expect(codes('lib/x.dart', withReason), isNot(contains(RuleCode.bdt006)));
    const withoutReason =
        '// codeality-dart: ignore-file[BDT006]\n'
        "const a = 'DELETE FROM users';\n";
    expect(codes('lib/x.dart', withoutReason), contains(RuleCode.bdt006));
  });

  test('a parse error is never suppressible', () {
    const text =
        '// codeality-dart: ignore-file[BDT000] reason: no\nclass A {\n';
    expect(codes('lib/a.dart', text), contains(RuleCode.bdt000));
  });
}
