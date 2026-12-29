import { matrixEntries } from './matrixEntries.mjs'

/**
 * The literal values a job's matrix gives `name`, `include` entries too and
 * a value that `exclude` drops on its own left out.
 */
export function matrixValues(job, name) {
  const matrix = job?.strategy?.matrix ?? {}
  const listed = Array.isArray(matrix[name]) ? matrix[name] : []
  const excluded = matrixEntries(matrix.exclude)
    .filter((entry) => Object.keys(entry).length === 1)
    .map((entry) => entry[name])
  const values = [
    ...listed.filter((value) => !excluded.includes(value)),
    ...matrixEntries(matrix.include).map((entry) => entry[name]),
  ]
  const literal = values.filter(
    (value) =>
      ['string', 'number', 'boolean'].includes(typeof value) &&
      !String(value).includes('${{'),
  )
  return [...new Set(literal.map(String))]
}
