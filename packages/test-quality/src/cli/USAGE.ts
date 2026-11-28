export const USAGE = `usage: codeality-test [--project <dir>] <command> [options]

  affected [--base <ref>] [--plan] [-- <vitest args>]
                                                        inner-loop run: only the tests the files changed since <ref> (default HEAD) reach,
                                                        the whole suite when a change can reach every test; never a substitute for the full gate
  check    [--json]                                     static findings: files run twice, DOM environments for DOM-free tests, uncached lint in git hooks
  measure  [--json] [--node-candidates] [--top <n>] [-- <vitest args>]
                                                        run the suite once, measured: phase shares, slowest files, peak memory, worker processes, host load;
                                                        --node-candidates reruns the DOM-free candidates under node to confirm which pass

exit codes: 0 passed, 1 findings, 2 invalid usage or configuration, 3 required tool missing or unusable
`
