/** The password of a database URL in both forms a tool can echo: as written in the URL, and decoded. */
export const urlPasswords = (url: string): string[] => {
  const { password } = new URL(url)
  return [password, decodeURIComponent(password)]
}
