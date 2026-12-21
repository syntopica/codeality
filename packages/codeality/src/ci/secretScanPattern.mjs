/** A command that scans for secrets: a gitleaks scan or the baseline script. */
export const SECRET_SCAN =
  /\bgitleaks\s+(?:detect|git|dir|protect)\b|\bsecrets:check\b/
