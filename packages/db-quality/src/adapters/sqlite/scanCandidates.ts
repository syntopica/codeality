import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'
import type { ScanCandidate } from '@/adapters/sqlite/ScanCandidate.js'
import type { SourceText } from '@/adapters/sqlite/SourceText.js'
import { sqlSources } from '@/adapters/sqlite/sqlSources.js'
import { targetOfSource } from '@/adapters/sqlite/targetOfSource.js'

/** What `name` stands for in the texts, one candidate per source shown under it. */
export const scanCandidates = (
  name: string,
  texts: SourceText[],
  names: DatabaseNames,
): ScanCandidate[] =>
  texts.flatMap(({ sql, ctes }, index) =>
    sqlSources(sql).flatMap((source) => {
      if (source.shown !== name) return []
      const target = targetOfSource(source, ctes, names)
      if (source.listed && target === 'unknown') return []
      return [{ target, scope: `${String(index)}:${String(source.group)}` }]
    }),
  )
