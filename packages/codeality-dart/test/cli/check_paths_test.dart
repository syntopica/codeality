import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:test/test.dart';

import '../support/run_cli_capture.dart';

void main() {
  late Directory project;

  void write(String relative, String text) {
    final file = File(p.join(project.path, relative));
    file.parent.createSync(recursive: true);
    file.writeAsStringSync(text);
  }

  setUp(() {
    project = Directory.systemTemp.createTempSync('cd-paths-');
    write('pubspec.yaml', 'name: fixture\n');
    write('lib/a.dart', 'class A {}\nclass B {}\n');
    write('lib/good.dart', 'class Good {}\n');
  });
  tearDown(() => project.deleteSync(recursive: true));

  test('paths restrict the report to those files or directories', () async {
    write('lib/sub/x.dart', 'class X {}\nclass Y {}\n');
    final (code, out, _) = await runCliCapture([
      'check',
      '--project',
      project.path,
      'lib/sub',
    ]);
    expect(code, 1);
    expect(out, contains('lib/sub/x.dart'));
    expect(out, isNot(contains('lib/a.dart')));
  });

  test('a path may be spelled with ./, a trailing slash or in full', () async {
    write('lib/sub/x.dart', 'class X {}\nclass Y {}\n');
    for (final path in [
      './lib/sub',
      'lib/sub/',
      'lib/../lib/sub/x.dart',
      p.join(project.path, 'lib', 'sub'),
      p.join(project.path, 'lib', 'sub', 'x.dart'),
    ]) {
      final (code, out, _) = await runCliCapture([
        'check',
        '--project',
        project.path,
        path,
      ]);
      expect(code, 1, reason: path);
      expect(out, contains('lib/sub/x.dart'), reason: path);
      expect(out, isNot(contains('lib/a.dart')), reason: path);
    }
  });

  test('the project root as a path checks everything', () async {
    for (final path in ['.', './', project.path]) {
      final (code, out, _) = await runCliCapture([
        'check',
        '--project',
        project.path,
        path,
      ]);
      expect(code, 1, reason: path);
      expect(out, contains('1 findings in 2 files'), reason: path);
    }
  });

  test('an absolute path through a symlink to the project matches', () async {
    final links = Directory.systemTemp.createTempSync('cd-links-');
    addTearDown(() => links.deleteSync(recursive: true));
    final link = Link(p.join(links.path, 'app'))..createSync(project.path);
    final (code, out, _) = await runCliCapture([
      'check',
      '--project',
      project.path,
      p.join(link.path, 'lib'),
    ]);
    expect(code, 1);
    expect(out, contains('lib/a.dart'));
  });

  test('a path that matches no file exits 2 and is named', () async {
    for (final path in [
      'lob',
      'li',
      '../lib',
      p.join(project.path, 'lib', 'gone.dart'),
    ]) {
      final (code, _, err) = await runCliCapture([
        'check',
        '--project',
        project.path,
        'lib',
        path,
      ]);
      expect(code, 2, reason: path);
      expect(err, contains('"$path" matches no Dart file'), reason: path);
    }
  });

  test(
    'an existing file outside the roots is skipped with a warning',
    () async {
      write('tool/release.dart', 'class R {}\nclass S {}\n');
      for (final (paths, expected, scanned) in [
        (['tool/release.dart'], 0, '0 findings in 0 files'),
        ([p.join(project.path, 'tool', 'release.dart')], 0, 'in 0 files'),
        (['tool/release.dart', 'lib/a.dart'], 1, '1 findings in 1 files'),
      ]) {
        final (code, out, err) = await runCliCapture([
          'check',
          '--project',
          project.path,
          ...paths,
        ]);
        expect(code, expected, reason: '$paths');
        expect(out, contains(scanned), reason: '$paths');
        expect(err, contains('${paths.first} not checked'), reason: '$paths');
      }
    },
  );

  test('an existing directory without a checked file exits 2', () async {
    write('tool/release.dart', 'class R {}\n');
    final (code, _, err) = await runCliCapture([
      'check',
      '--project',
      project.path,
      'tool',
    ]);
    expect(code, 2);
    expect(err, contains('"tool" matches no Dart file'));
  });
}
