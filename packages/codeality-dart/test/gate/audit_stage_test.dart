import 'package:codeality_dart/src/gate/audit_stage.dart';
import 'package:codeality_dart/src/gate/stage_result.dart';
import 'package:codeality_dart/src/gate/stage_status.dart';
import 'package:test/test.dart';

import '../support/repo_fixture.dart';
import '../support/stub_tool.dart';

const _member = 'name: member\nresolution: workspace\n';

void main() {
  late RepoFixture repo;
  setUp(() {
    repo = RepoFixture();
    // Finds what the lock file it is given names, as the real tool does.
    stubTool(
      repo.path('tools'),
      'osv-scanner',
      'cat "\$3" || exit 127\n! grep -q vulnerable "\$3"',
    );
  });
  tearDown(() => repo.dispose());

  Future<StageResult> audit(String project) => auditStage(
    repo.path(project),
    environment: {'PATH': '${repo.path('tools')}:/bin:/usr/bin'},
  );

  test('a package is audited with its own lock file', () async {
    repo
      ..write('app/pubspec.yaml', 'name: app\n')
      ..write('app/pubspec.lock', 'packages: {}\n');
    final result = await audit('app');
    expect(result.status, StageStatus.passed, reason: result.detail);
    expect(result.command, endsWith('--lockfile pubspec.lock'));
  });

  for (final entry in ['packages/core', './packages/core/', 'packages/*']) {
    test('a member listed as $entry is audited with the root lock', () async {
      repo
        ..write('pubspec.yaml', 'name: root\nworkspace:\n  - $entry\n')
        ..write('pubspec.lock', 'vulnerable\n')
        ..write('packages/pubspec.yaml', 'name: unrelated\n')
        ..write('packages/pubspec.lock', 'packages: {}\n')
        ..write('packages/core/pubspec.yaml', _member);
      final result = await audit('packages/core');
      expect(result.status, StageStatus.findings, reason: result.detail);
      expect(result.command, endsWith('--lockfile ../../pubspec.lock'));
    });
  }

  test('a member of a nested workspace uses the outermost lock', () async {
    repo
      ..write('pubspec.yaml', 'name: root\nworkspace: [group]\n')
      ..write('pubspec.lock', 'vulnerable\n')
      ..write('group/pubspec.yaml', '${_member}workspace: [core]\n')
      ..write('group/core/pubspec.yaml', _member);
    expect((await audit('group/core')).status, StageStatus.findings);
  });

  test('a root lock that is missing is named', () async {
    repo
      ..write('pubspec.yaml', 'name: root\nworkspace: [core]\n')
      ..write('core/pubspec.yaml', _member);
    final result = await audit('core');
    expect(result.status, StageStatus.failedToRun);
    expect(result.detail, contains('../pubspec.lock is missing'));
  });

  test('a member no workspace lists is an error that says so', () async {
    repo
      ..write('pubspec.yaml', 'name: root\nworkspace: [other]\n')
      ..write('pubspec.lock', 'packages: {}\n')
      ..write('core/pubspec.yaml', _member);
    final result = await audit('core');
    expect(result.status, StageStatus.failedToRun);
    expect(result.detail, contains('no parent pubspec.yaml lists'));
  });
}
