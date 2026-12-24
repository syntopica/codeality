import 'dart:io';

import 'package:codeality_dart/src/baseline/infrastructure_error.dart';
import 'package:codeality_dart/src/traversal/git_visible_files.dart';
import 'package:path/path.dart' as p;
import 'package:test/test.dart';

import '../support/repo_fixture.dart';
import '../support/run_cli_capture.dart';

void main() {
  const twoClasses = 'class A {}\nclass B {}\n';
  late RepoFixture repo;
  late String app;

  setUp(() {
    repo = RepoFixture();
    app = repo.path('app');
    repo
      ..write('app/pubspec.yaml', 'name: app\n')
      ..write('shared/lib/two.dart', twoClasses);
  });
  tearDown(() => repo.dispose());

  void config(String text) => repo.write('app/codeality-dart.yaml', text);

  Future<(int, String, String)> check([List<String> paths = const []]) =>
      runCliCapture(['check', '--project', app, ...paths]);

  test('a root outside the project directory is checked', () async {
    repo.write('app/lib/good.dart', 'class Good {}\n');
    config('source-roots: [lib, ../shared/lib]\n');
    final (code, out, _) = await check();
    expect(code, 1);
    expect(out, contains('../shared/lib/two.dart:1:1: BDT001'));
    expect(out, contains('1 findings in 2 files'));
  });

  test('an absolute root reads as the relative one', () async {
    repo.write('app/lib/a.dart', twoClasses);
    config('source-roots: ["${p.join(app, 'lib')}"]\n');
    final (code, out, _) = await check();
    expect(code, 1);
    expect(out, startsWith('lib/a.dart:1:1: BDT001'));
  });

  test('a root that is a symlink is checked under its own name', () async {
    Link(p.join(app, 'lib')).createSync('../shared/lib');
    final (code, out, _) = await check();
    expect(code, 1);
    expect(out, startsWith('lib/two.dart:1:1: BDT001'));
  });

  test('a linked file is checked, also when named; a broken link is not', () {
    repo.write('app/lib/good.dart', 'class Good {}\n');
    Link(p.join(app, 'lib/alpha.dart')).createSync('../../shared/lib/two.dart');
    Link(p.join(app, 'lib/gone.dart')).createSync('nowhere.dart');
    return Future.wait([
      for (final paths in [
        const <String>[],
        ['lib/alpha.dart'],
      ])
        check(paths).then((result) {
          final (code, out, _) = result;
          expect(code, 1);
          expect(out, contains('lib/alpha.dart:1:1: BDT001'));
          expect(out, isNot(contains('gone.dart')));
        }),
    ]);
  });

  test('a linked directory is named in a warning, not followed', () async {
    repo.write('app/lib/good.dart', 'class Good {}\n');
    Link(p.join(app, 'lib/src')).createSync('../../shared/lib');
    Link(p.join(app, 'lib/loop')).createSync('.');
    final (code, out, _) = await check();
    expect(code, 0);
    expect(out, contains('warning: lib/src is a linked directory'));
    expect(out, contains('0 findings in 1 files'));
  });

  test('a project git ignores exits 2 and names the setting', () async {
    repo
      ..write('.gitignore', 'app/\n')
      ..write('app/lib/a.dart', twoClasses);
    var (code, out, err) = await check();
    expect(code, 2);
    expect(err, contains('no Dart file to check under lib, bin, test'));
    expect(err, contains('respect-gitignore: false'));
    config('respect-gitignore: false\n');
    (code, out, err) = await check();
    expect(code, 1);
    expect(out, contains('lib/a.dart:1:1: BDT001'));
  });

  test('a source root git hides is a warning while tests remain', () async {
    repo
      ..write('app/.gitignore', 'lib/\n')
      ..write('app/lib/a.dart', twoClasses)
      ..write('app/test/a_test.dart', 'void main() {}\n');
    final (code, out, _) = await check();
    expect(code, 0);
    expect(
      out,
      contains('git hides every Dart file under the source root lib'),
    );
  });

  test('roots without a Dart file exit 2, one empty root does not', () async {
    Directory(p.join(app, 'lib')).createSync();
    Directory(p.join(app, 'bin')).createSync();
    var (code, out, err) = await check();
    expect(code, 2);
    expect(err, contains('no Dart file to check'));
    expect(err, isNot(contains('gitignore')));
    repo.write('app/lib/model.g.dart', twoClasses);
    (code, out, err) = await check();
    expect(code, 0, reason: err);
    expect(out, contains('0 findings in 1 files'));
  });

  test('path arguments that are all skipped still exit 0', () async {
    repo.write('app/lib/good.dart', 'class Good {}\n');
    final (code, out, _) = await check(['../shared/lib/two.dart']);
    expect(code, 0);
    expect(out, contains('0 findings in 0 files'));
  });

  test('the variables git gives its hooks do not hide a root', () {
    repo.write('app/lib/a.dart', twoClasses);
    expect(
      gitVisibleFiles(
        p.join(app, 'lib'),
        environment: {
          ...Platform.environment,
          'GIT_DIR': repo.path('.git'),
          'GIT_INDEX_FILE': '.git/index',
        },
      ),
      {'a.dart'},
    );
  });

  test('without git a repository is an infrastructure error', () {
    expect(
      () => gitVisibleFiles(app, environment: const {'PATH': ''}),
      throwsA(
        isA<InfrastructureError>().having(
          (e) => e.message,
          'message',
          allOf(contains('git'), contains('respect-gitignore: false')),
        ),
      ),
    );
    Directory(repo.path('.git')).deleteSync(recursive: true);
    expect(
      gitVisibleFiles(app, environment: const {'PATH': ''}),
      isNull,
      reason: 'no repository needs no git',
    );
  });

  test('a repository git cannot read is an infrastructure error', () async {
    repo.write('app/lib/a.dart', twoClasses);
    File(repo.path('.git/HEAD')).deleteSync();
    final (code, _, err) = await check();
    expect(code, 3);
    expect(err, contains('respect-gitignore: false'));
  });

  test('the CLI exits 3 without git and prints no stack trace', () async {
    repo.write('app/lib/a.dart', twoClasses);
    final result = await Process.run(
      Platform.resolvedExecutable,
      [p.absolute('bin/codeality_dart.dart'), 'check', '--project', app],
      environment: const {'PATH': ''},
    );
    expect(result.exitCode, 3, reason: '${result.stderr}');
    expect(result.stderr, startsWith('infrastructure error: git could not'));
    expect(result.stderr, isNot(contains('#0')));
  }, tags: ['integration']);
}
