/** Whether a raw `key=value` pair of a url's query sets the password; libpq decodes the key, so `p%61ssword` does too. */
export const isPasswordPair = (pair: string): boolean => {
  const key = pair.split('=', 1)[0] ?? ''
  try {
    return decodeURIComponent(key) === 'password'
  } catch {
    return false
  }
}
