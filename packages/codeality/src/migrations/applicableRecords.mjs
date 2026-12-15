import { compareSemver } from '../versions/compareSemver.mjs'

/**
 * The migration records of one package released after `from` (the
 * `.baseline-versions.json` stamp, or 0.0.0) up to and including `to` (the
 * installed version), oldest first.
 */
export function applicableRecords(records, { package: name, from, to }) {
  return records
    .filter(
      (record) =>
        record.package === name &&
        compareSemver(record.version, from) > 0 &&
        compareSemver(record.version, to) <= 0,
    )
    .sort((a, b) => compareSemver(a.version, b.version))
}
