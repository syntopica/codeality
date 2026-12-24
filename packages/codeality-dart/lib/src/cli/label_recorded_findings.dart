import '../baseline/baseline_file.dart';
import '../baseline/classify_fingerprints.dart';
import '../model/finding.dart';
import '../model/rule_code.dart';

/// [findings] with those the [baseline] records labelled `known`. All of them
/// go in at once, because a second copy of a recorded finding is new. A parse
/// error is never known: a file that does not parse was not checked.
List<Finding> labelRecordedFindings(
  List<Finding> findings,
  BaselineFile baseline,
) {
  final recorded = baseline.section('structure');
  final states = classifyFingerprints([
    for (final finding in findings) finding.fingerprint,
  ], recorded).states;
  return [
    for (final (index, finding) in findings.indexed)
      finding.withBaseline(
        finding.fingerprint,
        finding.code == RuleCode.bdt000 ? 'new' : states[index],
      ),
  ];
}
