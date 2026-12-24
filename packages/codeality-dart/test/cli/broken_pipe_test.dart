import 'dart:io';

import 'package:codeality_dart/src/cli/is_broken_pipe.dart';
import 'package:path/path.dart' as p;
import 'package:test/test.dart';

import '../support/repo_fixture.dart';

void main() {
  late Directory build;
  late String program;
  late RepoFixture repo;
  late String app;
  // Compiled once: starting from source takes seconds each time.
  setUpAll(() {
    build = Directory.systemTemp.createTempSync('cd-kernel-');
    program = p.join(build.path, 'cli.dill');
    Process.runSync(Platform.resolvedExecutable, [
      'compile',
      'kernel',
      '-o',
      program,
      'bin/codeality_dart.dart',
    ]);
  });
  tearDownAll(() => build.deleteSync(recursive: true));
  setUp(() {
    repo = RepoFixture();
    app = repo.dartPackage('app');
    repo.write('app/lib/a.dart', 'class A {}\nclass B {}\n');
  });
  tearDown(() => repo.dispose());

  /// Run `check` on the app with [after] appended to its shell command.
  ProcessResult check(String after) => Process.runSync('bash', [
    '-c',
    '"\$@" $after; exit \${PIPESTATUS[0]}',
    'bash',
    Platform.resolvedExecutable,
    program,
    'check',
    '--project',
    app,
  ]);

  test('a reader that is gone ends the run quietly, not with 0', () {
    final result = check('| true');
    expect(result.exitCode, 141);
    expect(result.stderr, isEmpty);
  }, tags: ['integration']);

  test('a clean project does not pass when its report was cut', () {
    repo.write('app/lib/a.dart', 'class A {}\n');
    expect(check('| true').exitCode, 141);
    expect(check('| cat').exitCode, 0);
  }, tags: ['integration']);

  test('a reader that takes everything changes nothing', () {
    final result = check('| cat');
    expect(result.exitCode, 1);
    expect(result.stdout, contains('1 findings in 1 files'));
  }, tags: ['integration']);

  test(
    'another failed write still prints its trace',
    () {
      final result = check('> /dev/full');
      expect(result.exitCode, 255);
      expect(result.stderr, contains('FileSystemException'));
      expect(result.stderr, contains('#0'));
    },
    tags: ['integration'],
    skip: File('/dev/full').existsSync() ? false : 'needs /dev/full',
  );

  test('only the broken pipe code is one', () {
    final code = Platform.isWindows ? 109 : 32;
    expect(
      isBrokenPipe(FileSystemException('writeFrom', '', OSError('', code))),
      isTrue,
    );
    expect(
      isBrokenPipe(const FileSystemException('w', '', OSError('', 28))),
      isFalse,
    );
    expect(isBrokenPipe(StateError('32')), isFalse);
  });
}
