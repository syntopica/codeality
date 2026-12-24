import 'config_error.dart';
import 'config_schema.dart';

/// Throw when [document] holds a key the schema does not know, so a typo
/// fails loudly instead of silently keeping a default. A scalar or a list where
/// the schema has nested keys fails too; an empty value keeps the defaults.
void rejectUnknownKeys(Map<Object?, Object?> document, [String prefix = '']) {
  for (final MapEntry(:key, :value) in document.entries) {
    final path = '$prefix$key';
    if (!configSchema.contains(path)) {
      throw ConfigError('unknown key "$path" in codeality-dart.yaml');
    }
    if (value is Map) {
      rejectUnknownKeys(value.cast<Object?, Object?>(), '$path.');
    } else if (value != null &&
        configSchema.any((known) => known.startsWith('$path.'))) {
      throw ConfigError('"$path" must be a mapping, got "$value"');
    }
  }
}
