/// The lines of [text] that hold only a comment.
Iterable<String> commentLines(String text) => text
    .split(RegExp(r'\r?\n'))
    .where((line) => line.trimLeft().startsWith('#'));
