import 'package:codeality_dart/src/init/parse_job.dart';
import 'package:codeality_dart/src/init/render_dart_job.dart';
import 'package:test/test.dart';
import 'package:yaml/yaml.dart';

void main() {
  String render(String folder) => renderDartJob(
    jobId: 'dart',
    workingDirectory: folder,
    flutter: false,
    sdkVersion: '3.13.0',
  );

  test('the folder is read back unchanged from the job', () {
    for (final folder in [
      '.',
      'apps/mobile',
      'apps/my app',
      'apps/x #2',
      'apps/a: b',
      'apps/say "hi"',
      r'apps/back\slash',
      '- x',
      '*x',
      '2024',
      'true',
      'null',
      ' padded ',
      'año',
    ]) {
      final job = parseJob('dart', render(folder))! as YamlMap;
      final run = (job['defaults'] as YamlMap)['run'] as YamlMap;
      expect(run['working-directory'], folder);
      expect(job['name'], 'codeality-dart ($folder)');
    }
  });

  test('an ordinary folder is written without quotes', () {
    final job = render('apps/mobile');
    expect(job, contains('working-directory: apps/mobile\n'));
    expect(job, contains('name: codeality-dart (apps/mobile)\n'));
  });
}
