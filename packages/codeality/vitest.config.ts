import { defineConfig } from 'vitest/config'

// The conformance checks are pure functions of a context object, so they need
// no filesystem and no fixtures on disk. `loadContext` and `applyFixes` are
// the two that touch the filesystem; they are covered through a temporary
// directory rather than mocked, because what they assert about is exactly the
// shape of a real repository.
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.mjs'],
    // Many tests build real repositories with dozens of git processes, which
    // takes over the default 5 s on a loaded machine.
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.mjs'],
      exclude: [
        // The legacy entry points are argument parsing and console output
        // around the units below; the parity runs against the real estate pin
        // their behaviour rather than a coverage target.
        'src/legacy/**',
      ],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
})
