// A plugin that keeps a timer running and never finishes closing. `vitest run`
// ends after its teardown timeout all the same, and so must the inventory.
export default {
  plugins: [
    {
      name: 'open-handle',
      configureServer() {
        setInterval(() => {}, 1000)
      },
      closeBundle: () => new Promise(() => {}),
    },
  ],
  test: { include: ['src/*.test.mjs'], teardownTimeout: 200 },
}
