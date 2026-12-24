/** Runs `work` with everything written to stdout sent to stderr instead: what a project's module prints is not the answer. */
export const withStdoutDiverted = async <T>(
  work: () => Promise<T>,
): Promise<T> => {
  const { stdout, stderr } = process
  const write = stdout.write.bind(stdout)
  stdout.write = stderr.write.bind(stderr)
  try {
    return await work()
  } finally {
    stdout.write = write
  }
}
