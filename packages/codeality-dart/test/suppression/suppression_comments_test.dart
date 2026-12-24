// codeality-dart: ignore-file[BDT006] reason: SQL samples under test

import 'package:codeality_dart/src/engine/check_project.dart';
import 'package:codeality_dart/src/engine/check_source_file.dart';
import 'package:codeality_dart/src/model/rule_code.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  (List<RuleCode>, List<String>) check(String text, [String path = 'lib/x']) {
    final warnings = <String>[];
    final findings = checkSourceFile(
      project.file('$path.dart', text),
      project.loaded,
      warn: warnings.add,
    );
    return ([for (final finding in findings) finding.code], warnings);
  }

  const wholeFile = 'codeality-dart: ignore-file[BDT001] reason: doc';
  const twoClasses = 'class A {}\nclass B {}\n';

  test('the marker counts only at the start of a line comment', () {
    for (final text in [
      "const a = '// $wholeFile';\nclass B {}\n",
      "const a = '''\n// $wholeFile\n''';\nclass B {}\n",
      '// Write `// $wholeFile` to skip it.\n$twoClasses',
      '/* // $wholeFile */\n$twoClasses',
    ]) {
      final (codes, _) = check(text);
      expect(codes, contains(RuleCode.bdt001), reason: text);
    }
  });

  test('a marker comment works wherever a comment may stand', () {
    for (final text in [
      '// $wholeFile\n$twoClasses',
      '//$wholeFile\n$twoClasses',
      '/// $wholeFile\n$twoClasses',
      '#!/usr/bin/env dart\n// $wholeFile\n$twoClasses',
      'class A {\n  // $wholeFile\n}\nclass B {}\n',
      'class A {} // $wholeFile\nclass B {}\n',
      '$twoClasses// $wholeFile',
      '// $wholeFile\r\nclass A {}\r\nclass B {}\r\n',
    ]) {
      final (codes, warnings) = check(text);
      expect(codes, isNot(contains(RuleCode.bdt001)), reason: text);
      expect(warnings, isEmpty, reason: text);
    }
  });

  test('an inline ignore after code still works with CRLF and at the end', () {
    const ignore = '// codeality-dart: ignore[BDT006]';
    for (final text in [
      "const x = 'DELETE FROM users'; $ignore\r\n",
      "const x = 'DELETE FROM users'; $ignore",
    ]) {
      final (codes, warnings) = check(text);
      expect(codes, isEmpty, reason: text);
      expect(warnings, isEmpty, reason: text);
    }
  });

  test('an inline ignore of a file-level rule leaves it and warns', () {
    final long = 'class X {\n${'  void f() {}\n' * 200}}\n';
    for (final (code, text, path) in [
      (RuleCode.bdt001, twoClasses, 'lib/x'),
      (RuleCode.bdt003, 'class Utils {}\n', 'lib/utils'),
      (RuleCode.bdt004, long, 'lib/x'),
    ]) {
      final (codes, warnings) = check(
        '// codeality-dart: ignore[${code.code}]\n$text',
        path,
      );
      expect(codes, contains(code));
      expect(warnings.single, startsWith('$path.dart:1: ignore[${code.code}]'));
      expect(warnings.single, contains('ignore-file[${code.code}] reason:'));
      final (allowed, silent) = check(
        '// codeality-dart: ignore-file[${code.code}] reason: test\n$text',
        path,
      );
      expect(allowed, isNot(contains(code)));
      expect(silent, isEmpty);
    }
  });

  test('the warning reaches the report', () {
    project.file(
      'lib/x.dart',
      '// codeality-dart: ignore[BDT001]\n$twoClasses',
    );
    expect(
      checkProject(project.root, project.loaded).warnings,
      contains(startsWith('lib/x.dart:1: ignore[BDT001] covers nothing')),
    );
  });
}
