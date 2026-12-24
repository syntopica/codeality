/**
 * The variables a Soda scan runs with. SETUPTOOLS_USE_DISTUTILS is not
 * optional: Soda 4.25 imports distutils, which Python 3.12 removed. Soda has
 * no setting for `sslrootcert`, so libpq gets it from its own variable.
 */
export const sodaEnvironment = (url: string): Record<string, string> => {
  const rootCertificate = new URL(url).searchParams.getAll('sslrootcert').at(-1)
  return {
    SETUPTOOLS_USE_DISTUTILS: 'local',
    ...(rootCertificate === undefined
      ? {}
      : { PGSSLROOTCERT: rootCertificate }),
  }
}
