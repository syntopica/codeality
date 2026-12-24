import 'dart:io';

import 'package:codeality_dart/src/baseline/baseline_file.dart';
import 'package:codeality_dart/src/baseline/read_baseline.dart';
import 'package:codeality_dart/src/baseline/structure_counts.dart';
import 'package:codeality_dart/src/baseline/write_baseline.dart';
import 'package:codeality_dart/src/config/load_config.dart';
import 'package:codeality_dart/src/engine/check_project.dart';
import 'package:codeality_dart/src/gate/stage_status.dart';
import 'package:codeality_dart/src/gate/structure_stage.dart';
import 'package:path/path.dart' as p;
import 'package:test/test.dart';

import '../support/run_cli_capture.dart';

void main() {
  late Directory project;
  late File baseline;

  setUp(() {
    project = Directory.systemTemp.createTempSync('cd-debt-');
    baseline = File(p.join(project.path, BaselineFile.fileName));
    Directory(p.join(project.path, 'lib')).createSync();
    File(p.join(project.path, 'lib/a.dart'))
        .writeAsStringSync('class A { void x( }\n');
    File(p.join(project.path, 'lib/two.dart'))
        .writeAsStringSync('class B {}\nclass C {}\n');
  });
  tearDown(() => project.deleteSync(recursive: true));

  Future<(int, String, String)> run(List<String> command) =>
      runCliCapture([...command, '--project', project.path]);

  test('create and update refuse it and write nothing', () async {
    for (final command in ['create', 'update']) {
      final (code, _, err) = await run([
        'baseline',
        command,
        '--sections',
        'structure',
      ]);
      expect(code, 1, reason: command);
      expect(err.trim(), contains('fix the parse error in lib/a.dart first'));
      expect(baseline.existsSync(), isFalse, reason: command);
    }
    const recorded = '{"schema_version": 1, "sections": {}}';
    baseline.writeAsStringSync(recorded);
    await run(['baseline', 'update', '--sections', 'structure']);
    expect(baseline.readAsStringSync(), recorded);
  });

  test('an entry already recorded for it counts as new', () async {
    final config = loadConfig(project.path);
    final findings = checkProject(project.path, config).findings;
    writeBaseline(
      project.path,
      BaselineFile(sections: {'structure': structureCounts(findings)}),
    );
    final (code, out, _) = await run(['baseline', 'check']);
    expect(code, 1);
    expect(out, contains('lib/a.dart:1:'));
    expect(out, isNot(contains('lib/two.dart')));
    expect(out, contains('1 new, 1 known, 0 resolved'));

    final stage = await structureStage(
      project.path,
      config,
      readBaseline(project.path),
    );
    expect(stage.status, StageStatus.findings);
    expect((stage.newCount, stage.knownCount), (1, 1));
  });
}
