// Test fixture: a complete finding with every field, overridable per test.
export function finding(overrides = {}) {
  return {
    schemaVersion: 1,
    repo: 'repo',
    project: '.',
    ecosystem: 'npm',
    id: 'gate:knip',
    subject: null,
    severity: 'error',
    status: 'open',
    expected: null,
    actual: 'knip is never invoked',
    evidence: [],
    fix: { kind: 'manual', text: null },
    ...overrides,
  }
}
