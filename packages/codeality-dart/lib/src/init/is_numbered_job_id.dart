/// Whether [id] is [base] or [base] with a number after it: `dart-a`, `dart-a-2`.
bool isNumberedJobId(String id, String base) =>
    id == base ||
    (id.startsWith('$base-') &&
        RegExp(r'^\d+$').hasMatch(id.substring(base.length + 1)));
