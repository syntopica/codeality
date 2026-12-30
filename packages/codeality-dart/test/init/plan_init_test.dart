import 'package:codeality_dart/src/init/apply_init.dart';
import 'package:codeality_dart/src/init/plan_disposition.dart';
import 'package:codeality_dart/src/init/plan_init.dart';
import 'package:codeality_dart/src/init/planned_file.dart';
import 'package:test/test.dart';
import 'package:yaml/yaml.dart';

import '../support/repo_fixture.dart';

void main() {
  late RepoFixture repo;
  late String app;
  setUp(() {
    repo = RepoFixture();
    app = repo.flutterApp('app');
  });
  tearDown(() => repo.dispose());

  void apply({bool force = false}) => applyInit(
    planInit(app, profile: 'app', force: force),
    force: force,
  );

  Iterable<Object?> devDependencies() =>
      ((loadYaml(repo.read('app/pubspec.yaml')) as YamlMap)['dev_dependencies']
              as YamlMap)
          .keys;

  const include = 'include:\n  - package:flutter_lints/flutter.yaml\n';

  test('a conflicting include keeps the package it names', () {
    repo.write('app/analysis_options.yaml', include);
    final pubspec = planInit(
      app,
      profile: 'app',
    ).singleWhere((f) => f.path.endsWith('pubspec.yaml'));
    expect(pubspec.detail, contains('keep flutter_lints'));
    apply();
    expect(repo.read('app/analysis_options.yaml'), include);
    expect(
      devDependencies(),
      containsAll(['codeality_lints', 'flutter_lints']),
    );
  });

  test('--force replaces the include and drops the package', () {
    repo.write('app/analysis_options.yaml', include);
    apply(force: true);
    expect(devDependencies(), isNot(contains('flutter_lints')));
  });

  test('a list with both sets is no conflict, and keeps the package', () {
    repo.write(
      'app/analysis_options.yaml',
      '$include  - package:codeality_lints/flutter.yaml\n',
    );
    apply();
    expect(devDependencies(), contains('flutter_lints'));
  });

  test('a conflict that does not name the package still drops it', () {
    repo.write(
      'app/analysis_options.yaml',
      'include:\n  - package:other_lints/all.yaml\n  - ../shared.yaml\n',
    );
    apply();
    expect(devDependencies(), isNot(contains('flutter_lints')));
  });

  test('a merged include drops the package', () {
    repo.write(
      'app/analysis_options.yaml',
      'include: package:flutter_lints/flutter.yaml\n',
    );
    apply();
    expect(devDependencies(), isNot(contains('flutter_lints')));
  });

  test('paths that differ only in punctuation get two CI jobs', () {
    final projects = [repo.flutterApp('apps/a-b'), repo.flutterApp('apps/a/b')];
    List<PlannedFile> plan(String project) =>
        planInit(project, profile: 'app', ciSdkVersion: '3.44.6', force: true);
    for (final project in projects) {
      applyInit(plan(project), force: true);
    }
    final jobs =
        (loadYaml(repo.read('.github/workflows/codeality.yml'))
                as YamlMap)['jobs']
            as YamlMap;
    expect(jobs.keys, containsAll(['dart-apps-a-b', 'dart-apps-a-b-2']));
    for (final project in projects) {
      final workflow = plan(project)
          .singleWhere((f) => f.path.endsWith('codeality.yml'));
      expect(workflow.disposition, PlanDisposition.unchanged);
    }
  });
}
