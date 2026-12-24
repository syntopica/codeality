import 'package:codeality_dart/src/engine/check_source_file.dart';
import 'package:codeality_dart/src/units/top_level_units.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  List<String> names(String text) => [
    for (final unit in topLevelUnits(project.file('lib/mode.dart', text).unit))
      unit.name,
  ];

  const getter = 'int get mode => 1;\n';
  const setter = 'set mode(int value) {}\n';

  test('a getter and a setter of one name are one unit, in any order', () {
    expect(names('$getter$setter'), ['mode']);
    expect(names('$setter$getter'), ['mode']);
  });

  test('the pair is named like any other unit', () {
    List<String> messages(String path) => [
      for (final finding in checkSourceFile(
        project.file(path, '$getter$setter'),
        project.loaded,
      ))
        '${finding.code.code}: ${finding.message}',
    ];
    expect(messages('lib/mode.dart'), isEmpty);
    expect(messages('lib/other.dart').single, contains('name it mode.dart'));
  });

  test('only one getter and one setter join', () {
    expect(names('$getter$getter'), ['mode', 'mode']);
    expect(names('$setter$setter'), ['mode', 'mode']);
    expect(names('$getter$setter$setter'), ['mode', 'mode']);
    expect(names('${getter}set speed(int value) {}\n'), ['mode', 'speed']);
    expect(names('int _mode = 1;\n$getter$setter'), ['_mode', 'mode']);
    expect(names('void mode() {}\n$setter'), ['mode', 'mode']);
  });
}
