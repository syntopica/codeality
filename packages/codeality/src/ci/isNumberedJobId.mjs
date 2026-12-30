/** Whether `id` is `base` or `base` with a number after it: `dart-a-2`. */
export function isNumberedJobId(id, base) {
  return (
    id === base ||
    (id.startsWith(`${base}-`) && /^\d+$/.test(id.slice(base.length + 1)))
  )
}
