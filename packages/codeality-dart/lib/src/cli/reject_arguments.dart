import 'package:args/command_runner.dart';

/// Refuse the positional arguments of a [command] that covers the whole
/// project. Ignoring them made `baseline update lib/a.dart` record the debt of
/// every file, and `init sub` write into the current project.
void rejectArguments(Command<int> command) {
  final arguments = command.argResults!.rest;
  if (arguments.isEmpty) return;
  command.usageException(
    'Unexpected argument "${arguments.first}": ${command.name} covers the '
    'whole project. Use --project to name another one.',
  );
}
