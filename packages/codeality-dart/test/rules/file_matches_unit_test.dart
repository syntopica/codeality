import 'package:codeality_dart/src/model/rule_code.dart';
import 'package:codeality_dart/src/rules/file_matches_unit.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  test('the file is named after its unit', () {
    final rule = FileMatchesUnit();
    expect(
      rule.check(
        project.file('lib/foo_bar.dart', 'class FooBar {}'),
        project.loaded,
      ),
      isEmpty,
    );
    final finding = rule
        .check(project.file('lib/foo_bar.dart', 'class Baz {}'), project.loaded)
        .single;
    expect(finding.code, RuleCode.bdt002);
    expect(finding.subject, 'Baz');
    expect(finding.message, contains('baz.dart'));
  });

  test('a widget and its State match the widget', () {
    const text =
        'class Counter extends StatefulWidget {}\nclass _CounterState extends State<Counter> {}\n';
    expect(
      FileMatchesUnit().check(
        project.file('lib/counter.dart', text),
        project.loaded,
      ),
      isEmpty,
    );
  });

  test('a sealed hierarchy is named after the sealed class', () {
    const text =
        'class Circle extends Shape {}\nsealed class Shape {}\n'
        'class Square extends Shape {}\n';
    final rule = FileMatchesUnit();
    expect(
      rule.check(project.file('lib/shape.dart', text), project.loaded),
      isEmpty,
    );
    expect(
      rule
          .check(project.file('lib/shapes.dart', text), project.loaded)
          .single
          .subject,
      'Shape',
    );
  });

  test('a private unit matches without its underscore', () {
    expect(
      FileMatchesUnit().check(
        project.file('lib/hidden.dart', 'class _Hidden {}'),
        project.loaded,
      ),
      isEmpty,
    );
  });

  test('IPv4 and OAuth are one word, and the older spelling passes', () {
    final rule = FileMatchesUnit();
    for (final (name, stem, older) in [
      ('IPv4Address', 'ipv4_address', 'i_pv4_address'),
      ('OAuthToken', 'oauth_token', 'o_auth_token'),
    ]) {
      for (final accepted in [stem, older]) {
        final file = project.file('lib/$accepted.dart', 'class $name {}');
        expect(rule.check(file, project.loaded), isEmpty, reason: accepted);
      }
      final file = project.file('lib/other.dart', 'class $name {}');
      expect(
        rule.check(file, project.loaded).single.message,
        contains('name it $stem.dart'),
      );
    }
  });

  test('entrypoints, data and multi-unit files are not judged', () {
    final rule = FileMatchesUnit();
    expect(
      rule.check(
        project.file('lib/main.dart', 'void main() {}'),
        project.loaded,
      ),
      isEmpty,
    );
    expect(
      rule.check(
        project.file('lib/x.dart', 'class A {}\nclass B {}'),
        project.loaded,
      ),
      isEmpty,
    );
  });

  test('it is reported at the declaration, not at its comment', () {
    for (final (text, line) in [
      ('/// Docs.\nclass Baz {}', 2),
      ("@Deprecated('x')\nclass Baz {}", 2),
      ('/// Docs.\n/// More.\n@immutable\nabstract class Baz {}', 4),
      ('class Baz {}', 1),
    ]) {
      final location = FileMatchesUnit()
          .check(project.file('lib/foo.dart', text), project.loaded)
          .single
          .location;
      expect((location.line, location.column), (line, 1), reason: text);
    }
  });
}
