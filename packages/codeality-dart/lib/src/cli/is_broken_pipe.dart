import 'dart:io';

/// Whether [error] says that the reader of our output is gone. The codes are
/// EPIPE on POSIX, and ERROR_BROKEN_PIPE and ERROR_NO_DATA on Windows, where 32
/// is a sharing violation.
bool isBrokenPipe(Object error) {
  final code = switch (error) {
    FileSystemException(:final osError) => osError?.errorCode,
    SocketException(:final osError) => osError?.errorCode,
    StdoutException(:final osError) => osError?.errorCode,
    _ => null,
  };
  return (Platform.isWindows ? const [109, 232] : const [32]).contains(code);
}
