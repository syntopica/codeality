// The index of the script after `workspaces foreach -A --from x` or
// `workspaces run`.
export function skipForeach(words, index) {
  let next = index + 1
  while (words[next]?.startsWith('-')) {
    next += /^(?:--from|--include|--exclude|--jobs|-j)$/.test(words[next])
      ? 2
      : 1
  }
  return next
}
