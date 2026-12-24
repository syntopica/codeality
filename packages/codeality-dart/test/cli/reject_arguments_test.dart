import 'package:test/test.dart';

import '../support/repo_fixture.dart';
import '../support/run_cli_capture.dart';

const _baseline = 'app/.codeality-dart-baseline.json';

void main() {
  late RepoFixture repo;
  late String app;
  setUp(() {
    repo = RepoFixture();
    app = repo.dartPackage('app');
    repo.write('app/lib/a.dart', 'class A {}\nclass B {}\n');
  });
  tearDown(() => repo.dispose());

  test('a command for the whole project refuses a path', () async {
    for (final command in [
      ['baseline', 'create', '--sections', 'structure'],
      ['baseline', 'update', '--sections', 'structure'],
      ['baseline', 'check'],
      ['gate'],
      ['init', '--apply'],
    ]) {
      final (code, out, err) = await runCliCapture([
        ...command,
        '--project',
        app,
        'lib/a.dart',
      ]);
      expect(code, 2, reason: '$command');
      expect(out, isEmpty, reason: '$command');
      expect(
        err,
        allOf(contains('"lib/a.dart"'), contains('--project')),
        reason: '$command',
      );
      expect(repo.exists(_baseline), isFalse, reason: '$command');
      expect(repo.exists('app/codeality-dart.yaml'), isFalse);
    }
  });

  test('an update that names a file keeps the recorded debt', () async {
    final update = [
      'baseline',
      'update',
      '--sections',
      'structure',
      '--project',
      app,
    ];
    await runCliCapture(update);
    final recorded = repo.read(_baseline);
    repo.write('app/lib/c.dart', 'class C {}\nclass D {}\n');
    final (code, _, _) = await runCliCapture([...update, 'lib/a.dart']);
    expect(code, 2);
    expect(repo.read(_baseline), recorded);
  });
}
