import { stripVTControlCharacters } from 'node:util'

/** The last `count` lines of a tool's output that hold any text, without colors. */
export const lastLines = (output: string, count: number): string[] =>
  stripVTControlCharacters(output)
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line !== '')
    .slice(-count)
