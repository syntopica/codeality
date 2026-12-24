import '../config/config_error.dart';
import 'baseline_file.dart';

/// The counts recorded in the section [name]. Checked while reading: a wrong
/// value would otherwise surface far from the file that holds it.
Map<String, int> readSection(String name, Object? value) {
  Never refuse(String reason) =>
      throw ConfigError('${BaselineFile.fileName}: section "$name" $reason');
  if (value is! Map<String, Object?>) refuse('must be an object');
  final counts = <String, int>{};
  for (final MapEntry(key: fingerprint, value: count) in value.entries) {
    if (count is! int || count < 1) {
      refuse(
        'must count "$fingerprint" with a whole number of at least 1, '
        'got $count',
      );
    }
    counts[fingerprint] = count;
  }
  return counts;
}
