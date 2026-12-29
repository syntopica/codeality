/**
 * Whether a flag added at the end of `command` misses the tool: a script runner
 * reads it as its own, and `npm run` keeps it without a `--`.
 */
export function dropsFlags(command) {
  return (
    /\b(?:run-[ps]|npm-run-all2?|concurrently)\b/.test(command) ||
    (/\bnpm\s+(?:run|run-script|test|t)\b/.test(command) &&
      !/\s--(?:\s|$)/.test(command))
  )
}
