// Each gate, the script name that conventionally runs it, and the command
// fragment that proves it ran even when the project spells it inline. Matching
// on both is what lets a repo write `pnpm exec knip` or `depcruise src`
// directly instead of going through the named script.
export const GATES = [
  {
    id: 'type-check',
    script: 'type-check',
    tool: /\btsc\b|\bvue-tsc\b|\btype-check\b/,
  },
  // Only ESLint satisfies this. oxlint is a pre-filter with no type
  // information, so it cannot see most of what the baseline enforces;
  // accepting it here would let a repository drop the real gate and still
  // report as wired.
  { id: 'lint', script: 'lint', tool: /\beslint\b/ },
  { id: 'format', script: 'format:check', tool: /prettier\s+--check/ },
  { id: 'test', script: 'test', tool: /\bvitest\b|\bjest\b|\bnode --test\b/ },
  { id: 'dupes', script: 'dupes', tool: /baseline-dupes|\bjscpd\b/ },
  { id: 'knip', script: 'knip', tool: /\bknip\b/ },
  {
    id: 'deps:graph',
    script: 'deps:graph',
    tool: /baseline-deps-graph|\bdepcruise\b|dependency-cruiser/,
  },
  {
    id: 'type-coverage',
    script: 'type-coverage',
    tool: /baseline-type-coverage|\btype-coverage\b/,
  },
  { id: 'secrets', script: 'secrets:check', tool: /\bgitleaks\b/ },
  // A command, not a word: `\baudit\b` used to match `test:audit`, the suite
  // audit's script, and passed repositories that never audit a dependency.
  {
    id: 'audit',
    script: 'audit:check',
    tool: /\b(?:pnpm|npm|yarn|bun)\s+audit\b|\bbaseline-audit\b|\bosv-scanner\b/,
  },
  // The test-suite audit `@syntopica/test-quality` ships. Its own gate, and
  // only where the package is declared.
  {
    id: 'test-audit',
    script: 'test:audit',
    tool: /\bcodeality-test(?:\s+--project\s+\S+)?\s+check\b/,
    when: (deps) => Object.hasOwn(deps, '@syntopica/test-quality'),
  },
]
