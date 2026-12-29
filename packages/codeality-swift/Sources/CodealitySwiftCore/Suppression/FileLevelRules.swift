/// The rules about a file as a whole, reported at 1:1. No line holds what they
/// report, so only an `ignore-file` with a reason covers them.
let fileLevelRules: Set<RuleCode> = [.bsw001, .bsw002, .bsw003, .bsw004]
