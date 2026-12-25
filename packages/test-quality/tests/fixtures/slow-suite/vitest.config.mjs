export default {
  test: {
    include: ['src/**/*.test.mjs'],
    reporters: ['default', '@syntopica/test-quality/slow-tests'],
  },
}
