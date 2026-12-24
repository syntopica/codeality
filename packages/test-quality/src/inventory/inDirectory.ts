/** A command as one line that says where it runs: `cd web && npm run lint`. */
export const inDirectory = (directory: string, command: string): string => {
  if (directory === '.') return command
  const target = /^[\w./-]+$/.test(directory) ? directory : `'${directory}'`
  return `cd ${target} && ${command}`
}
