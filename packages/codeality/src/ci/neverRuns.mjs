/** Whether a workflow job or step is switched off with `if: false`. */
export function neverRuns(node) {
  return /^(?:false|\$\{\{\s*false\s*\}\})$/.test(String(node?.if ?? '').trim())
}
