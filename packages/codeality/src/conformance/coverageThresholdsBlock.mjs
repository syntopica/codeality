/** The `thresholds` block the coverage fix inserts into a test-runner config. */
export const COVERAGE_THRESHOLDS_BLOCK = `      thresholds: {
        // vitest's own ratchet: the first run with --coverage raises each
        // value to what the suite actually reaches and writes it back here.
        // Entering an existing repository at a flat 80 turns the build red on
        // day one, and a gate that starts red gets deleted rather than met.
        autoUpdate: true,
        lines: 0,
        functions: 0,
        branches: 0,
        statements: 0,
      },
`
