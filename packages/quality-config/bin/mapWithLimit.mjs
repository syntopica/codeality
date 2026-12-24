/**
 * Run `task` over every item, at most `limit` at a time, and return the results
 * in the order of the items.
 */
export async function mapWithLimit(items, limit, task) {
  const results = Array.from({ length: items.length })
  const queue = items.entries()
  const worker = async () => {
    for (const [index, item] of queue) results[index] = await task(item)
  }
  await Promise.all(Array.from({ length: limit }, worker))
  return results
}
