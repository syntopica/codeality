import 'dart:io';

import 'package:codeality_dart/src/baseline/baseline_file.dart';
import 'package:codeality_dart/src/baseline/infrastructure_error.dart';
import 'package:codeality_dart/src/baseline/read_baseline.dart';
import 'package:codeality_dart/src/baseline/write_baseline.dart';
import 'package:path/path.dart' as p;
import 'package:test/test.dart';

void main() {
  const debt = BaselineFile(
    sections: {
      'structure': {'f1': 2},
    },
  );
  late Directory project;
  late File file;

  setUp(() {
    project = Directory.systemTemp.createTempSync('cd-write-');
    file = File(p.join(project.path, BaselineFile.fileName));
  });
  tearDown(() => project.deleteSync(recursive: true));

  test('a write that fails leaves the previous baseline as it was', () {
    writeBaseline(project.path, debt);
    final before = file.readAsBytesSync();
    // Stands in for a full disk: the temporary file cannot be written.
    Directory('${file.path}.$pid.tmp').createSync();
    expect(
      () => writeBaseline(project.path, const BaselineFile(sections: {})),
      throwsA(isA<InfrastructureError>()),
    );
    expect(file.readAsBytesSync(), before);
  });

  test('a rename that fails removes the temporary file', () {
    Directory(file.path).createSync();
    expect(
      () => writeBaseline(project.path, debt),
      throwsA(isA<InfrastructureError>()),
    );
    expect(project.listSync().map((entry) => p.basename(entry.path)), [
      BaselineFile.fileName,
    ]);
  });

  test('only the baseline is left behind', () {
    writeBaseline(project.path, debt);
    writeBaseline(project.path, debt);
    expect(project.listSync(), hasLength(1));
  });

  test('a symlinked baseline stays a symlink', () {
    final shared = File(p.join(project.path, 'shared', 'debt.json'));
    shared.parent.createSync();
    shared.writeAsStringSync('{}');
    Link(file.path).createSync('shared/debt.json');
    writeBaseline(project.path, debt);
    expect(FileSystemEntity.isLinkSync(file.path), isTrue);
    expect(shared.readAsStringSync(), contains('"f1": 2'));
    expect(readBaseline(project.path)!.section('structure'), {'f1': 2});
    expect(shared.parent.listSync(), hasLength(1));
  });
}
