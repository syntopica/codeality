/**
 * Whether a hook's text runs gitleaks over the whole git history: a `detect`
 * or `git` scan with no commit range (`--log-opts`) that is not limited to
 * staged changes or plain files.
 */
export function scansWholeHistory(text) {
  return text
    .replace(/\\\n/g, ' ')
    .split('\n')
    .some(
      (line) =>
        !/^\s*#/.test(line) &&
        /\bgitleaks\s+(?:detect|git)\b/.test(line) &&
        !/--(?:log-opts|staged|pre-commit|no-git)\b/.test(line),
    )
}
