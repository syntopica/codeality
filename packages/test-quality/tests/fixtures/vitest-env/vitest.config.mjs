// A project that leaves its framework plugin out under vitest and picks its
// files by the variables the vitest CLI sets before it loads this config.
const { NODE_ENV, TEST, VITEST } = process.env

export default {
  plugins: [
    !VITEST && {
      name: 'framework',
      config() {
        throw new Error('the framework plugin does not run under vitest')
      },
    },
  ],
  test: { include: [`src/${String(TEST)}-${String(NODE_ENV)}.test.mjs`] },
}
