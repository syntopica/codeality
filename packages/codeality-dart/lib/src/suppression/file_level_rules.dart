import '../model/rule_code.dart';

/// The rules about a file as a whole, reported at 1:1. No line holds what they
/// report, so only an `ignore-file` with a reason covers them.
const Set<RuleCode> fileLevelRules = {
  RuleCode.bdt001,
  RuleCode.bdt003,
  RuleCode.bdt004,
};
