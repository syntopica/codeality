import 'dart:io';

import 'package:codeality_dart/src/config/config_error.dart';
import 'package:codeality_dart/src/config/load_config.dart';
import 'package:codeality_dart/src/gate/default_gate_stages.dart';
import 'package:path/path.dart' as p;
import 'package:test/test.dart';

import '../support/run_cli_capture.dart';

void main() {
  late Directory project;
  setUp(() => project = Directory.systemTemp.createTempSync('cd-stages-'));
  tearDown(() => project.deleteSync(recursive: true));

  test('no source root stops the gate before its first stage', () async {
    expect(
      () => defaultGateStages(project.path, loadConfig(project.path), null),
      throwsA(isA<ConfigError>()),
    );
    for (final flags in [
      <String>[],
      ['--fail-fast'],
    ]) {
      final (code, out, err) = await runCliCapture([
        'gate',
        '--project',
        project.path,
        ...flags,
      ]);
      expect(code, 2, reason: '$flags');
      expect(out, isEmpty);
      expect(err, contains('no source root exists'));
    }
  });

  test('a project with only tests has every stage', () {
    File(p.join(project.path, 'codeality-dart.yaml'))
        .writeAsStringSync('source-roots: []\n');
    Directory(p.join(project.path, 'test')).createSync();
    expect(
      defaultGateStages(project.path, loadConfig(project.path), null),
      hasLength(6),
    );
  });
}
