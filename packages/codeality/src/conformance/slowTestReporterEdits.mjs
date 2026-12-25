import { SLOW_TEST_REPORTER } from './slowTestReporter.mjs'

const CONFIG_IMPORT = /import \{(?=([^}]*)\}\s*from\s*(['"])vitest\/config['"])/

/**
 * The insertions that add the slow-test reporter to a Vitest config, or null
 * when a person has to place it: the config sets its own reporters, imports
 * nothing by name from `vitest/config`, or has no single outermost `test`
 * block. Vitest reads reporters from that one only, never from a project's.
 */
export function slowTestReporterEdits(text) {
  const imported = CONFIG_IMPORT.exec(text)
  if (!imported || /\breporters\s*:/.test(text)) return null
  const indents = [...text.matchAll(/^([ \t]*)test: \{\n/gm)].map(
    ([, indent]) => indent,
  )
  if (!indents.length) return null
  const outer = indents.reduce((a, b) => (b.length < a.length ? b : a))
  if (indents.filter((indent) => indent === outer).length > 1) return null
  const pad = `${outer}  `
  const quote = imported[2]
  return [
    {
      pattern: String.raw`(?<=^|\n)${outer}test: \{\n`,
      content: `${pad}reporters: [\n${pad}  ...configDefaults.reporters,\n${pad}  ${quote}${SLOW_TEST_REPORTER.module}${quote},\n${pad}],\n`,
    },
    ...(/\bconfigDefaults\b/.test(imported[1])
      ? []
      : [{ pattern: CONFIG_IMPORT.source, content: ' configDefaults,' }]),
  ]
}
