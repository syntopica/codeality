/** The targets of `nx run x` or `nx run-many -t a b`, from the words after `nx`. */
export function nxTasks(words) {
  if (words[0] === 'run') return words.slice(1, 2)
  if (words[0] !== 'run-many') return []
  const tasks = []
  let reading = false
  for (const word of words.slice(1)) {
    const flag = /^(?:-t|--targets?)(?:=(.*))?$/.exec(word)
    if (flag) {
      reading = flag[1] === undefined
      tasks.push(...(flag[1]?.split(',') ?? []))
    } else if (word.startsWith('-')) reading = false
    else if (reading) tasks.push(...word.split(','))
  }
  return tasks.filter(Boolean)
}
