import 'dart:io';

import 'package:codeality_dart/src/init/repository_root.dart';
import 'package:test/test.dart';

import '../support/repo_fixture.dart';

void main() {
  late RepoFixture repo;
  setUp(() => repo = RepoFixture());
  tearDown(() => repo.dispose());

  test('it is the nearest directory with a .git folder or file', () {
    expect(repositoryRoot(repo.dartPackage('apps/a')), repo.root);
    expect(repositoryRoot(repo.root), repo.root);
    repo.write('linked/.git', 'gitdir: ../.git/worktrees/linked\n');
    final project = repo.dartPackage('linked/apps/a');
    expect(repositoryRoot(project), repo.path('linked'));
  });

  test('outside a repository it is the project', () {
    Directory(repo.path('.git')).deleteSync(recursive: true);
    final project = repo.dartPackage('apps/a');
    expect(repositoryRoot(project), project);
  });

  test('init writes the workflow there without git on PATH', () {
    final project = repo.dartPackage('apps/a');
    final result = Process.runSync(
      Platform.resolvedExecutable,
      [
        'bin/codeality_dart.dart',
        'init',
        '--ci',
        '--apply',
        '--project',
        project,
      ],
      environment: {'PATH': ''},
    );
    expect(result.exitCode, 0, reason: '${result.stderr}');
    expect(repo.exists('.github/workflows/codeality.yml'), isTrue);
    expect(repo.exists('apps/a/.github'), isFalse);
  }, tags: ['integration']);
}
