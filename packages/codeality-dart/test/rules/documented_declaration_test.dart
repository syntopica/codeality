import 'package:codeality_dart/src/engine/check_project.dart';
import 'package:codeality_dart/src/model/finding.dart';
import 'package:codeality_dart/src/model/rule_code.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  List<Finding> check(String text) {
    project.file('lib/a.dart', text);
    return checkProject(project.root, project.loaded).findings;
  }

  const declarations = {
    RuleCode.bdt002: ('', 'class Foo {}'),
    RuleCode.bdt005: ("export 'b.dart';\n", 'class A {}'),
    RuleCode.bdt007: ('', "part 'b.dart';"),
  };

  test('an ignore on the line of the declaration works below a comment', () {
    for (final MapEntry(key: code, value: (before, declaration))
        in declarations.entries) {
      for (final above in ['', '/// Docs.\n', "@Deprecated('x')\n"]) {
        final text = '$before$above$declaration';
        expect(check('$text\n').single.code, code, reason: text);
        final ignored = '$text // codeality-dart: ignore[${code.code}]\n';
        expect(check(ignored), isEmpty, reason: ignored);
      }
    }
  });

  test('another part under the same comment is another finding', () {
    final recorded = check("/// Part.\npart 'b.dart';\n").single;
    final changed = check("/// Part.\npart 'other.dart';\n").single;
    expect(changed.fingerprint, isNot(recorded.fingerprint));
  });

  test('a comment does not change the fingerprint of a declaration', () {
    for (final (before, declaration) in declarations.values) {
      final plain = check('$before$declaration\n').single;
      final documented = check('$before/// Docs.\n$declaration\n').single;
      expect(documented.fingerprint, plain.fingerprint, reason: declaration);
    }
    // The undocumented form keeps the value released versions recorded.
    expect(check("part 'b.dart';\n").single.fingerprint, '4a0061f39f78023c');
  });
}
