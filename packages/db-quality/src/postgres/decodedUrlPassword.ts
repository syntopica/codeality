import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/** A percent-encoded password decoded, or a ConfigError naming where the url came from. */
export const decodedUrlPassword = (encoded: string, source: string): string => {
  try {
    return decodeURIComponent(encoded)
  } catch {
    throw new ConfigError(`${source} password is not valid percent-encoding`)
  }
}
