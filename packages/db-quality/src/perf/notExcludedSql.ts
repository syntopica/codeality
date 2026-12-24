import { PLATFORM_NOISE } from '@/perf/PLATFORM_NOISE.js'

/**
 * Conditions that leave out the platform's statements and those `perf.ignore`
 * names. The server judges them because it holds the whole text, while only
 * its start is read. A noise pattern sees the text from its keyword on; an
 * ignore entry is a plain substring of all of it, comments included.
 */
export const notExcludedSql = (ignore: string[]): string[] => [
  ...PLATFORM_NOISE.map(
    ({ source, flags }) =>
      `t.statement ${flags.includes('i') ? '!~*' : '!~'} '${source}'`,
  ),
  ...ignore.map((fragment) => {
    const literal = fragment.replaceAll('\\', '\\\\').replaceAll("'", "''")
    return `strpos(t.whole, E'${literal}') = 0`
  }),
]
