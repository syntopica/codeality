@Tags(['integration'])
library;

import 'dart:io';

import 'package:codeality_dart/src/assets/jscpd_defaults.dart';
import 'package:codeality_dart/src/baseline/baseline_file.dart';
import 'package:codeality_dart/src/config/load_config.dart';
import 'package:codeality_dart/src/gate/duplicates_stage.dart';
import 'package:codeality_dart/src/gate/stage_result.dart';
import 'package:codeality_dart/src/gate/stage_status.dart';
import 'package:path/path.dart' as p;
import 'package:test/test.dart';

const _block = '''
int score(List<int> values) {
  var total = 0;
  for (final value in values) {
    if (value > 10) {
      total += value * 2;
    } else if (value > 5) {
      total += value + 3;
    } else {
      total -= value;
    }
  }
  return total + values.length * 7 - values.first;
}
''';

void main() {
  late Directory scratch;
  late Directory project;

  Future<StageResult> run() =>
      duplicatesStage(project.path, loadConfig(project.path), null);

  void write(String relative, String text) {
    final file = File(p.join(project.path, relative));
    file.parent.createSync(recursive: true);
    file.writeAsStringSync(text);
  }

  void trackEverything() {
    for (final arguments in [
      ['init', '-q'],
      ['add', '--force', '.'],
    ]) {
      Process.runSync('git', arguments, workingDirectory: project.path);
    }
  }

  setUp(() {
    scratch = Directory.systemTemp.createTempSync('cd-dupes-');
    project = scratch;
    write('pubspec.yaml', 'name: fixture\n');
    write('lib/a.dart', _block);
    write('lib/b.dart', _block.replaceFirst('score', 'rank'));
  });
  tearDown(() => scratch.deleteSync(recursive: true));

  test(
    'without a baseline, duplication over the threshold is a finding',
    () async {
      final result = await duplicatesStage(
        project.path,
        loadConfig(project.path),
        null,
      );
      expect(result.status, StageStatus.findings);
      expect(result.findings, isNotEmpty);
      expect(
        result.findings.map((f) => f.location.path),
        everyElement(startsWith('lib/')),
      );
    },
  );

  test('a recorded clone passes; another copy of it between the same files is new', () async {
    final first = await duplicatesStage(
      project.path,
      loadConfig(project.path),
      null,
    );
    final baseline = BaselineFile(
      sections: {
        'duplicates': {for (final f in first.findings) f.fingerprint: 1},
      },
    );
    final known = await duplicatesStage(
      project.path,
      loadConfig(project.path),
      baseline,
    );
    expect(known.status, StageStatus.passed);
    write('lib/a.dart', '$_block\n${_block.replaceFirst('score', 'again')}');
    write(
      'lib/b.dart',
      '${_block.replaceFirst('score', 'rank')}\n${_block.replaceFirst('score', 'more')}',
    );
    final grown = await duplicatesStage(
      project.path,
      loadConfig(project.path),
      baseline,
    );
    expect(grown.status, StageStatus.findings);
    expect(grown.newCount, greaterThan(0));
  });

  for (final parent in ['build', 'vendor/dist', 'we[i]rd {a,b}/target']) {
    test('a checkout under $parent/ is scanned like any other', () async {
      project = Directory(p.join(scratch.path, parent, 'app'))
        ..createSync(recursive: true);
      write('lib/a.dart', _block);
      write('lib/b.dart', _block.replaceFirst('score', 'rank'));
      final result = await run();
      expect(result.status, StageStatus.findings, reason: result.detail);
      expect(result.findings.single.location.path, startsWith('lib/'));
    });
  }

  test('a symlinked project is scanned with the same exclusions', () async {
    write('lib/build/copy.dart', _block);
    final link = Link(p.join(scratch.path, 'link'))..createSync(project.path);
    project = Directory(link.path);
    final result = await run();
    expect(result.findings, hasLength(1), reason: result.detail);
  });

  test(
    'build output and generated files inside the project stay out',
    () async {
      write(
        'codeality-dart.yaml',
        'schema-version: 1\nsource-roots: [lib, vendor]\n'
            "roles:\n  generated: ['lib/b.dart']\n",
      );
      write('lib/build/copy.dart', _block);
      write('lib/a.g.dart', _block);
      write('vendor/copy.dart', _block);
      final result = await run();
      expect(result.status, StageStatus.passed, reason: result.detail);
    },
  );

  test('clones between files with a generated header stay out', () async {
    const header = '// GENERATED CODE - DO NOT MODIFY BY HAND\n';
    for (final name in ['a', 'b', 'we[i]rd {c,d}']) {
      write('lib/$name.dart', '$header$_block\n$_block');
    }
    final generated = await run();
    expect(generated.status, StageStatus.passed, reason: generated.detail);
    write('lib/c.dart', _block);
    write('lib/d.dart', _block);
    final result = await run();
    expect(result.status, StageStatus.findings);
    final clone = result.findings.single;
    expect('${clone.location.path} ${clone.message}', contains('lib/c.dart'));
    expect('${clone.location.path} ${clone.message}', contains('lib/d.dart'));
  });

  test('a scan that misses tracked sources fails to run', () async {
    write('.gitignore', '*.dart\n');
    write('lib/long.dart', '$_block\n$_block');
    trackEverything();
    final result = await run();
    expect(result.status, StageStatus.failedToRun);
    expect(result.detail, contains('lib/long.dart'));
  });

  test('respect-gitignore: false scans ignored sources too', () async {
    write('.gitignore', '*.dart\n');
    write(
      'codeality-dart.yaml',
      'schema-version: 1\nrespect-gitignore: false\n',
    );
    trackEverything();
    expect((await run()).status, StageStatus.findings);
  });

  test('files too short or excluded leave nothing to scan, and pass', () async {
    write('lib/a.dart', 'int one() => 1;\n');
    write('lib/b.dart', 'int two() => 2;\n');
    write('lib/c.g.dart', '$_block\n$_block\n$_block');
    write('vendor/copy.dart', '$_block\n$_block\n$_block');
    write(
      'codeality-dart.yaml',
      'schema-version: 1\nsource-roots: [lib, vendor]\n',
    );
    expect((await run()).status, StageStatus.passed);
  });

  test(
    'without npx on PATH the stage fails to run and names the command',
    () async {
      final result = await duplicatesStage(
        project.path,
        loadConfig(project.path),
        null,
        environment: const {'PATH': ''},
      );
      expect(result.status, StageStatus.failedToRun);
      expect(result.command, contains('jscpd@${JscpdDefaults.version}'));
    },
  );
}
