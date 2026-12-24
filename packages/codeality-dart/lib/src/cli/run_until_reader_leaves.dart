import 'dart:async';
import 'dart:io';

import 'is_broken_pipe.dart';

/// Run [program] and end the process quietly when the reader of its output
/// closes the pipe, as `| head` does. The failed write is reported to the zone,
/// not to the code that wrote. Any other error stays uncaught, with its trace.
void runUntilReaderLeaves(Future<void> Function() program) {
  runZonedGuarded(program, (error, stackTrace) {
    // 128 + SIGPIPE, as for any POSIX program. Not 0: the report was cut short.
    if (isBrokenPipe(error)) exit(141);
    Error.throwWithStackTrace(error, stackTrace);
  });
}
