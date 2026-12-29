import { matrixValues } from './matrixValues.mjs'

const REFERENCE = /\$\{\{\s*matrix\.([\w-]+)\s*\}\}/

/**
 * A `run:` block once per literal value of each matrix key it names. A key
 * whose values are not written in the workflow is left as it is, and so is one
 * that would go past `room` blocks: GitHub runs at most 256 jobs of a matrix.
 */
export function expandMatrix(text, job, room = 256) {
  const name = REFERENCE.exec(text)?.[1]
  if (!name) return text
  const values = matrixValues(job, name)
  if (!values.length || values.length > room) return text
  // eslint-disable-next-line security/detect-non-literal-regexp -- `name` is [\w-]+
  const every = new RegExp(REFERENCE.source.replace('([\\w-]+)', name), 'g')
  return values
    .map((value) =>
      expandMatrix(
        text.replace(every, () => value),
        job,
        Math.floor(room / values.length),
      ),
    )
    .join('\n')
}
