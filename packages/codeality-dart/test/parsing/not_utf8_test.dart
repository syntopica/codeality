import 'dart:convert';
import 'dart:io';

import 'package:codeality_dart/src/baseline/infrastructure_error.dart';
import 'package:codeality_dart/src/config/load_config.dart';
import 'package:codeality_dart/src/gate/find_scannable_source.dart';
import 'package:codeality_dart/src/gate/fingerprint_analyzer_findings.dart';
import 'package:codeality_dart/src/model/gate_finding.dart';
import 'package:codeality_dart/src/model/location.dart';
import 'package:codeality_dart/src/parsing/parse_source_file.dart';
import 'package:path/path.dart' as p;
import 'package:test/test.dart';

import '../support/run_cli_capture.dart';

void main() {
  late Directory project;

  void writeLatin1(String relative, String text) {
    final file = File(p.join(project.path, relative));
    file.parent.createSync(recursive: true);
    file.writeAsBytesSync(latin1.encode(text));
  }

  setUp(() {
    project = Directory.systemTemp.createTempSync('cd-latin1-');
    writeLatin1('pubspec.yaml', 'name: fixture\n');
  });
  tearDown(() => project.deleteSync(recursive: true));

  Future<(int, String, String)> check() =>
      runCliCapture(['check', '--project', project.path]);

  test(
    'a source file is a BDT000 finding and the others are checked',
    () async {
      writeLatin1('lib/cafe.dart', '// Café\nclass Cafe {}\n');
      writeLatin1('lib/two.dart', 'class A {}\nclass B {}\n');
      final (code, out, _) = await check();
      expect(code, 1);
      expect(out, contains('lib/cafe.dart:1:1: BDT000 parse-error: '));
      expect(out, contains('not valid UTF-8'));
      expect(out, contains('lib/two.dart:1:1: BDT001'));
      expect(out, contains('2 findings in 2 files'));
    },
  );

  test('a generated file stays exempt', () async {
    writeLatin1('lib/a.g.dart', '// Café\n');
    writeLatin1('lib/b.dart', '// GENERATED CODE\n// Café\nclass C {}\n');
    final (code, out, _) = await check();
    expect(code, 0, reason: out);
  });

  test('the configuration file is a configuration error', () async {
    writeLatin1('lib/good.dart', 'class Good {}\n');
    writeLatin1('codeality-dart.yaml', '# Café\nschema-version: 1\n');
    final (code, _, err) = await check();
    expect(code, 2);
    expect(err, contains('codeality-dart.yaml is not valid UTF-8'));
  });

  test('the other gate stages read past the wrong byte', () {
    final lines = List.filled(200, 'final x = f(1, 2, 3);\n').join();
    writeLatin1('lib/cafe.dart', '// Café\n$lines');
    expect(
      findScannableSource(project.path, loadConfig(project.path)),
      'lib/cafe.dart',
    );
    final findings = fingerprintAnalyzerFindings(const [
      GateFinding(
        code: 'x',
        message: 'x',
        location: Location('lib/cafe.dart', 1, 1),
      ),
    ], project.path);
    expect(findings.single.fingerprint, hasLength(16));
  });

  test('a file that cannot be read is an infrastructure error', () {
    Directory(p.join(project.path, 'lib/gone.dart'))
        .createSync(recursive: true);
    for (final path in ['lib/gone.dart', 'lib/missing.dart']) {
      expect(
        () => parseSourceFile(project.path, path, loadConfig(project.path)),
        throwsA(
          isA<InfrastructureError>().having(
            (e) => e.message,
            'message',
            contains(path),
          ),
        ),
      );
    }
  });
}
