/// The debt was not recorded because some files do not parse: what else is
/// wrong in them is unknown. The CLI exits 1 on it.
final class UnparsedSourcesError implements Exception {
  const UnparsedSourcesError(this.paths);

  final List<String> paths;

  String get message =>
      'nothing recorded: fix the parse error in ${paths.join(', ')} first';

  @override
  String toString() => 'UnparsedSourcesError: $message';
}
