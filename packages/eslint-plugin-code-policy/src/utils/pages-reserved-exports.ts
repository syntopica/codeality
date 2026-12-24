// What a file under `pages/` exports for its framework: the data functions and
// route segment config of the Next.js pages router, and the endpoint and page
// options of Astro.
export const PAGES_RESERVED_EXPORTS = new Set([
  'config',
  'runtime',
  'maxDuration',
  'getStaticProps',
  'getStaticPaths',
  'getServerSideProps',
  'reportWebVitals',
  'prerender',
  'partial',
  'ALL',
])
