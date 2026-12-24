// vitest does not apply `--environment` to projects: this one stays on jsdom.
export default {
  test: {
    projects: [
      {
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['src/**/*.test.mjs'],
        },
      },
    ],
  },
}
