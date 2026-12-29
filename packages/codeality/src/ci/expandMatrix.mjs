import { matrixValues } from './matrixValues.mjs'

const REFERENCE = /\$\{\{\s*matrix\.([\w-]+)\s*\}\}/

/**
 * A `run:` block once per literal value of each matrix key it names. A key
 * whose values are not written in the workflow is left as it is.
 */
export function expandMatrix(text, job) {
  const name = REFERENCE.exec(text)?.[1]
  if (!name) return text
  const values = matrixValues(job, name)
  if (!values.length) return text
  // eslint-disable-next-line security/detect-non-literal-regexp -- `name` is [\w-]+
  const every = new RegExp(REFERENCE.source.replace('([\\w-]+)', name), 'g')
  return values
    .map((value) =>
      expandMatrix(
        text.replace(every, () => value),
        job,
      ),
    )
    .join('\n')
}
