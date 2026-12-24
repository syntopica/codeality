import 'dart:convert';

import 'package:test/test.dart';

import '../support/repo_fixture.dart';
import '../support/run_cli_capture.dart';

void main() {
  late RepoFixture repo;
  late String app;
  setUp(() {
    repo = RepoFixture();
    app = repo.flutterApp('app');
  });
  tearDown(() => repo.dispose());

  test('plan mode writes nothing', () async {
    final (code, out, _) = await runCliCapture(['init', '--project', app]);
    expect(code, 0);
    expect(out, contains('create'));
    expect(repo.exists('app/analysis_options.yaml'), isFalse);
    expect(repo.read('app/pubspec.yaml'), contains('flutter_lints'));
  });

  test('--check --json plans one file per line', () async {
    // A pure Dart package: its CI job pins the running SDK, so the test does
    // not need flutter.
    final core = repo.dartPackage('core');
    final (code, out, _) = await runCliCapture([
      'init',
      '--project',
      core,
      '--check',
      '--json',
      '--ci',
    ]);
    expect(code, 0);
    final plan = {
      for (final line in const LineSplitter().convert(out))
        (jsonDecode(line) as Map<String, dynamic>)['path']:
            jsonDecode(line) as Map<String, dynamic>,
    };
    expect(plan['pubspec.yaml']!['disposition'], 'merge');
    expect(plan['pubspec.yaml']!['content'], contains('codeality_lints'));
    expect(plan, contains('../.github/workflows/codeality.yml'));
    expect(repo.exists('core/analysis_options.yaml'), isFalse);
  });

  test('--apply writes creates and merges', () async {
    final (code, _, _) = await runCliCapture([
      'init',
      '--project',
      app,
      '--apply',
    ]);
    expect(code, 0);
    expect(repo.read('app/analysis_options.yaml'), contains('codeality_lints'));
    expect(repo.read('app/pubspec.yaml'), contains('codeality_lints'));
    expect(repo.exists('app/codeality-dart.yaml'), isTrue);
  });

  test('--check exits 2 on a conflict; --force replaces it', () async {
    repo.write(
      'app/analysis_options.yaml',
      'include:\n  - package:lints/core.yaml\n',
    );
    final (code, _, _) = await runCliCapture([
      'init',
      '--project',
      app,
      '--check',
    ]);
    expect(code, 2);
    await runCliCapture(['init', '--project', app, '--force']);
    expect(repo.read('app/analysis_options.yaml'), contains('codeality_lints'));
  });

  test('an existing codeality-dart.yaml is never overwritten', () async {
    repo.write(
      'app/codeality-dart.yaml',
      'schema-version: 1\ncoverage-threshold: 42\n',
    );
    await runCliCapture(['init', '--project', app, '--force']);
    expect(repo.read('app/codeality-dart.yaml'), contains('42'));
  });

  test('an empty analysis_options.yaml is filled in', () async {
    repo.write('app/analysis_options.yaml', '');
    final (code, _, _) = await runCliCapture([
      'init',
      '--project',
      app,
      '--apply',
    ]);
    expect(code, 0);
    expect(repo.read('app/analysis_options.yaml'), contains('codeality_lints'));
  });

  test(
    'without a usable pubspec.yaml init exits 2 and writes nothing',
    () async {
      final empty = repo.path('empty');
      repo.write('empty/notes.txt', '');
      Future<void> rejects(String message) async {
        final (code, _, err) = await runCliCapture([
          'init',
          '--project',
          empty,
          '--force',
        ]);
        expect(code, 2);
        expect(err, contains(message));
        expect(repo.exists('empty/analysis_options.yaml'), isFalse);
      }

      await rejects('no pubspec.yaml in');
      repo.write('empty/pubspec.yaml', '');
      await rejects('pubspec.yaml must be a mapping');
      repo.write('empty/pubspec.yaml', 'name: [');
      await rejects('pubspec.yaml is not valid YAML');
    },
  );

  test('an analysis_options.yaml that is not YAML exits 2', () async {
    repo.write('app/analysis_options.yaml', 'include: [');
    final (code, _, err) = await runCliCapture(['init', '--project', app]);
    expect(code, 2);
    expect(err, contains('analysis_options.yaml is not valid YAML'));
  });

  test('--check writes nothing, also with --apply or --force', () async {
    repo.write(
      'app/analysis_options.yaml',
      'include: [package:lints/x.yaml]\n',
    );
    final pubspec = repo.read('app/pubspec.yaml');
    for (final flag in ['--apply', '--force']) {
      final (code, out, _) = await runCliCapture([
        'init',
        '--project',
        app,
        '--check',
        flag,
      ]);
      expect(code, 2, reason: flag);
      expect(out, isNot(contains('wrote')), reason: flag);
      expect(repo.exists('app/codeality-dart.yaml'), isFalse, reason: flag);
      expect(repo.read('app/pubspec.yaml'), pubspec, reason: flag);
      expect(
        repo.read('app/analysis_options.yaml'),
        contains('package:lints/x.yaml'),
        reason: flag,
      );
    }
  });
}
