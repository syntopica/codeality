import 'dart:convert';

/// [bytes] as text without a byte order mark, or null when they are not
/// UTF-8.
String? decodeUtf8(List<int> bytes) {
  try {
    return utf8.decode(bytes);
  } on FormatException {
    return null;
  }
}
