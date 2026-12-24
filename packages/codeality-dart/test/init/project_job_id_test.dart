import 'package:codeality_dart/src/init/project_job_id.dart';
import 'package:test/test.dart';

void main() {
  test('derives the job id from the path relative to the repository', () {
    expect(projectJobId('/r', '/r/apps/mobile'), 'dart-apps-mobile');
    expect(
      projectJobId('/r', '/r/packages/click_core'),
      'dart-packages-click-core',
    );
  });

  test('any path gives an id GitHub accepts', () {
    final ids = {
      for (final path in ['apps/my app', 'example.app', 'apps/añb+c (2)'])
        path: projectJobId('/r', '/r/$path'),
    };
    expect(ids.values, everyElement(matches(RegExp(r'^[A-Za-z_][\w-]*$'))));
    expect(ids['apps/my app'], 'dart-apps-my-app');
    expect(ids['example.app'], 'dart-example-app');
  });

  test('a project at the repository root is plain dart', () {
    expect(projectJobId('/r', '/r'), 'dart');
  });
}
