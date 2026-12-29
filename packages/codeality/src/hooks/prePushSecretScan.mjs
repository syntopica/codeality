/**
 * The pre-push secret scan the baseline wires: only the commits no `origin`
 * branch has yet, those that only a tag reaches included. Scanning the whole history again on every push takes longer
 * as the repository grows; `secrets:check` still does it in CI.
 */
export const PRE_PUSH_SECRET_SCAN =
  'gitleaks git --no-banner --redact --log-opts="HEAD --branches --tags --not --remotes=origin"'
