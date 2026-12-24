import 'dart:io';
import 'dart:typed_data';

import '../baseline/infrastructure_error.dart';

/// The content of [file]. One that cannot be read says nothing about the
/// project, so it is an [InfrastructureError], not a finding.
Uint8List readBytes(File file) {
  try {
    return file.readAsBytesSync();
  } on FileSystemException catch (error) {
    final reason = error.osError?.message ?? error.message;
    throw InfrastructureError('${file.path} could not be read: $reason');
  }
}
