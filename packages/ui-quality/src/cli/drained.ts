import type { Writable } from 'node:stream'

/** Resolves when everything written to a stream has left it: a pipe holds 64 KB, and exiting drops the rest. */
export const drained = async (stream: Writable): Promise<void> =>
  new Promise((resolve) => {
    stream.write('', () => {
      resolve()
    })
  })
