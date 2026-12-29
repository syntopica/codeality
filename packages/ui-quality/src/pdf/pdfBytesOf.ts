import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

/** The bytes of a PDF named by a path under the project or by an HTTP address. */
export const pdfBytesOf = async (
  root: string,
  input: string,
): Promise<Uint8Array> => {
  if (!/^https?:\/\//.test(input))
    return new Uint8Array(await readFile(resolve(root, input)))
  const response = await fetch(input, { signal: AbortSignal.timeout(30_000) })
  if (!response.ok) throw new Error(`HTTP ${String(response.status)}`)
  return new Uint8Array(await response.arrayBuffer())
}
