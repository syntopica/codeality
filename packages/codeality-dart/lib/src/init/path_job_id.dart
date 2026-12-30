/// The CI job id a repository-relative path asks for: `dart` at the root, else
/// `dart-` plus the path with everything but ASCII letters, digits and `-`
/// turned into `-`. GitHub rejects the whole workflow when one id holds a
/// space or a dot.
String pathJobId(String relative) => relative == '.'
    ? 'dart'
    : 'dart-${relative.replaceAll(RegExp('[^A-Za-z0-9-]'), '-')}';
