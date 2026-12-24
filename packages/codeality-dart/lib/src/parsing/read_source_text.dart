import 'dart:convert';
import 'dart:io';

import 'decode_utf8.dart';
import 'read_bytes.dart';

/// The text of a source [file] and whether it is UTF-8, as Dart requires. A
/// file that is not keeps its readable part, with a replacement character for
/// each wrong byte; the caller must report it, not take it for a clean file.
({String text, bool isUtf8}) readSourceText(File file) {
  final bytes = readBytes(file);
  final text = decodeUtf8(bytes);
  return (
    text: text ?? utf8.decode(bytes, allowMalformed: true),
    isUtf8: text != null,
  );
}
