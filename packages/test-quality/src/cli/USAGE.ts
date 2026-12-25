export const USAGE = `usage: codeality-test [--project <dir>] <command> [options]

  affected [--base <ref> | --staged] [--plan] [-- <vitest args>]
                                                        inner-loop run: only the tests the files changed since <ref> (default HEAD) reach,
                                                        the whole suite when a change can reach every test; never a substitute for the full gate;
                                                        ends by naming the slow test files, without failing;
                                                        --staged reads only the index against HEAD, for a pre-commit hook
  check    [--json]                                     static findings: files run twice, DOM environments for DOM-free tests, uncached lint in git hooks
  measure  [--json] [--node-candidates] [--coverage-overhead] [--top <n>] [--lint-targets <paths>] [--format-targets <paths>] [--doctor-subset <files>] [-- <vitest args>]
                                                        run the suite once, measured: phase shares, slowest files and tests, obsolete snapshots, peak memory, worker processes, host load;
                                                        --node-candidates reruns the DOM-free candidates under node to confirm which pass;
                                                        path lists accept a single path or a JSON array; doctor requires exact test files;
                                                        --coverage-overhead reruns the suite with coverage flipped and reports what coverage adds to the wall time

exit codes: 0 passed, 1 findings, 2 invalid usage or configuration, 3 required tool missing or unusable
`
