import 'dart:convert';

import 'package:codeality_dart/src/baseline/baseline_file.dart';
import 'package:test/test.dart';

import '../support/repo_fixture.dart';
import '../support/run_cli_capture.dart';

void main() {
  late RepoFixture repo;
  late String app;
  setUp(() {
    repo = RepoFixture();
    app = repo.dartPackage('app');
    repo.write('app/lib/a.dart', "part 'x.dart';\n");
  });
  tearDown(() => repo.dispose());

  Future<(int, String, String)> run(List<String> command) =>
      runCliCapture([...command, '--project', app]);

  Future<void> record() =>
      run(['baseline', 'create', '--sections', 'structure']);

  Future<List<String>> states([List<String> paths = const []]) async {
    final (_, out, _) = await run(['check', '--format', 'json', ...paths]);
    final document = jsonDecode(out) as Map<String, Object?>;
    return [
      for (final finding in document['findings']! as List)
        '${(finding as Map)['path']} ${finding['baseline_state']}',
    ];
  }

  test('the report tells recorded debt from new debt', () async {
    expect(await states(), ['lib/a.dart new']);
    await record();
    repo.write('app/lib/b.dart', "part 'y.dart';\n");
    expect(await states(), ['lib/a.dart known', 'lib/b.dart new']);
    expect(await states(['lib/a.dart']), ['lib/a.dart known']);
  });

  test('a second copy of a recorded finding is new', () async {
    await record();
    repo.write('app/lib/a.dart', "part 'x.dart';\npart 'x.dart';\n");
    expect(await states(), ['lib/a.dart known', 'lib/a.dart new']);
  });

  test('a parse error is never known', () async {
    repo.write('app/lib/a.dart', 'class A { void x( }\n');
    final (_, out, _) = await run(['check', '--format', 'json']);
    final document = jsonDecode(out) as Map<String, Object?>;
    final recorded = {
      for (final finding in document['findings']! as List)
        (finding as Map)['fingerprint']: 9,
    };
    repo.write(
      'app/${BaselineFile.fileName}',
      jsonEncode({
        'schema_version': BaselineFile.currentSchemaVersion,
        'sections': {'structure': recorded},
      }),
    );
    expect(await states(), contains('lib/a.dart new'));
  });

  test('the text output and the exit code ignore the baseline', () async {
    final before = await run(['check']);
    await record();
    expect(await run(['check']), before);
    expect(before.$1, 1);
  });
}
