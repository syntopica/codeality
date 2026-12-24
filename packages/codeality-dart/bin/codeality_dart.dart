import 'dart:io';

import 'package:codeality_dart/src/cli/run_cli.dart';
import 'package:codeality_dart/src/cli/run_until_reader_leaves.dart';

void main(List<String> args) => runUntilReaderLeaves(() async {
  exitCode = await runCli(args, out: stdout, err: stderr);
});
