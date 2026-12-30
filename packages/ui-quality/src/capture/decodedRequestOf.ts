/** A sent request with its percent encoding read, or as sent when it has none. */
export const decodedRequestOf = (sent: string): string => {
  try {
    return decodeURIComponent(sent)
  } catch {
    return sent
  }
}
