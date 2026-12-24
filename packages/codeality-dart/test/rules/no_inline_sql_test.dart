// codeality-dart: ignore-file[BDT006] reason: SQL samples are the input under test.

import 'dart:convert';
import 'dart:io';

import 'package:codeality_dart/src/model/rule_code.dart';
import 'package:codeality_dart/src/rules/looks_like_sql.dart';
import 'package:codeality_dart/src/rules/no_inline_sql.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  int findings(String text, [String path = 'lib/a.dart']) =>
      NoInlineSql().check(project.file(path, text), project.loaded).length;

  // The table every codeality tool is tested with.
  final table = jsonDecode(
    File('test/rules/sql_strings.json').readAsStringSync(),
  ) as Map<String, dynamic>;

  test('every statement of the shared table is SQL', () {
    final statements = (table['sql'] as List<dynamic>).cast<String>();
    expect(statements.where((text) => !looksLikeSql(text)), isEmpty);
  });

  test('no prose of the shared table is SQL', () {
    final prose = (table['prose'] as List<dynamic>).cast<String>();
    expect(prose.where(looksLikeSql), isEmpty);
  });

  test('a SQL string literal is a finding with the rule code', () {
    final found = NoInlineSql()
        .check(
          project.file(
            'lib/a.dart',
            "const q = 'SELECT id, name FROM songs WHERE id = ?';",
          ),
          project.loaded,
        )
        .single;
    expect(found.code, RuleCode.bdt006);
    expect(found.message, contains('**/*.drift'));
  });

  test('adjacent strings are joined and reported once', () {
    expect(findings("const q = 'SELECT id '\n    'FROM users';"), 1);
  });

  test('a query inside an interpolation of adjacent strings is found', () {
    int column(String text) => NoInlineSql()
        .check(project.file('lib/a.dart', text), project.loaded)
        .single
        .location
        .column;
    const inner = "'SELECT * FROM users'";
    for (final text in [
      "final q = 'x \${f($inner)}';",
      "final q = 'x ' 'y \${f($inner)}';",
      "final q = 'x \${f($inner)}' ' y';",
      "final q = 'x ' 'y \${f('a ' 'b \${g($inner)}')}';",
    ]) {
      expect(column(text), text.indexOf(inner) + 1, reason: text);
    }
  });

  test('a query split over interpolated parts is one finding', () {
    expect(findings(r"f(t) => 'SELECT id ' 'FROM ${t('a')} ' 'WHERE x';"), 1);
    expect(findings(r"f(t) => 'SELECT id FROM $t ' 'WHERE id = $t';"), 1);
  });

  test('multi-line strings are read whole', () {
    expect(findings("const q = '''\nSELECT id\nFROM users\n''';"), 1);
  });

  test('interpolated strings use their static parts', () {
    expect(findings(r"String q(String t) => 'SELECT id FROM $t';"), 1);
  });

  test('drift customSelect with inline SQL is a finding', () {
    expect(findings("final r = db.customSelect('SELECT * FROM songs');"), 1);
  });

  test('tests are held to the same rule', () {
    expect(findings("const q = 'DELETE FROM users';", 'test/a_test.dart'), 1);
  });

  test('ordinary strings pass', () {
    expect(findings("const s = 'Select an option from the menu below';"), 0);
  });
}
