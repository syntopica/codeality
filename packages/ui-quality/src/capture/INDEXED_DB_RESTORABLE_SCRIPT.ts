/**
 * Whether every IndexedDB value of the page's origin survives a storageState
 * file. A `CryptoKey`, a `Blob` or a file handle is written as an empty object,
 * which the app then reads back in place of the real one.
 */
export const INDEXED_DB_RESTORABLE_SCRIPT = `(async () => {
  const KEPT = /^(Object|Array|Date|RegExp|Map|Set|Error|ArrayBuffer|(Big)?(Ui|I)nt\\d+(Clamped)?Array|Float\\d+Array)$/
  const seen = new Set()
  const kept = (value) => {
    if (typeof value !== 'object' || value === null || seen.has(value)) return true
    seen.add(value)
    const type = Object.prototype.toString.call(value).slice(8, -1)
    if (!KEPT.test(type)) return false
    if (type === 'Map') return [...value].every(([key, item]) => kept(key) && kept(item))
    if (type === 'Set') return [...value].every(kept)
    return type !== 'Object' && type !== 'Array' ? true : Object.values(value).every(kept)
  }
  const done = (request) => new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    for (const { name } of await indexedDB.databases()) {
      const database = await done(indexedDB.open(name))
      try {
        for (const store of database.objectStoreNames) {
          const values = await done(database.transaction(store).objectStore(store).getAll())
          if (!values.every(kept)) return false
        }
      } finally {
        database.close()
      }
    }
    return true
  } catch {
    return false
  }
})()`
