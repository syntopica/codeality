import type { Readable } from 'node:stream'

/** Collects a stream from now on; the returned function gives the text so far. */
export const collectText = (stream: Readable): (() => string) => {
  let text = ''
  stream.setEncoding('utf8')
  stream.on('data', (chunk: string) => {
    text += chunk
  })
  return () => text
}
