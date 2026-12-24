import 'package:yaml/yaml.dart';

/// The packages whose options files the analysis options in [text] include,
/// with `include:` as one URI or a list.
Set<String> includedPackages(String text) {
  final document = loadYaml(text);
  final include = document is YamlMap ? document['include'] : null;
  return {
    for (final entry in include is YamlList ? include : [include])
      if (Uri.tryParse('$entry') case Uri(
        scheme: 'package',
        pathSegments: [final package, ...],
      ))
        package,
  };
}
