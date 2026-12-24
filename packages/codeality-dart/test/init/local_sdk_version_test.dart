import 'dart:io';

import 'package:codeality_dart/src/baseline/infrastructure_error.dart';
import 'package:codeality_dart/src/init/local_sdk_version.dart';
import 'package:test/test.dart';

import '../support/repo_fixture.dart';
import '../support/stub_tool.dart';

const _machine = '''
cat <<'JSON'
{
  "frameworkVersion": "3.47.6",
  "channel": "stable"
}
JSON''';

void main() {
  late RepoFixture repo;
  late Map<String, String> onlyStubs;
  setUp(() {
    repo = RepoFixture();
    onlyStubs = {'PATH': '${repo.path('tools')}:/bin:/usr/bin'};
  });
  tearDown(() => repo.dispose());

  void stub(String name, String body) =>
      stubTool(repo.path('tools'), name, body);

  test('a Dart package pins the running SDK', () {
    expect(
      localSdkVersion(repo.dartPackage('core'), environment: {'PATH': ''}),
      Platform.version.split(' ').first,
    );
  });

  test('a Flutter app pins the Flutter version, past any banner', () {
    stub('flutter', 'echo "Welcome to {Flutter}!"\n$_machine');
    expect(
      localSdkVersion(repo.flutterApp('app'), environment: onlyStubs),
      '3.47.6',
    );
  });

  test('fvm answers when flutter itself is not installed', () {
    stub('fvm', '[ "\$1" = flutter ] || exit 1\n$_machine');
    expect(
      localSdkVersion(repo.flutterApp('app'), environment: onlyStubs),
      '3.47.6',
    );
  });

  test('no Flutter, or a broken one, is an error that names it', () {
    final app = repo.flutterApp('app');
    final error = throwsA(
      isA<InfrastructureError>().having(
        (e) => e.message,
        'message',
        contains('put flutter on PATH'),
      ),
    );
    expect(() => localSdkVersion(app, environment: const {'PATH': ''}), error);
    stub('flutter', 'echo "{ not json }"');
    expect(() => localSdkVersion(app, environment: onlyStubs), error);
    stub('flutter', 'exit 1');
    expect(() => localSdkVersion(app, environment: onlyStubs), error);
  });
}
