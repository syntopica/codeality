// The trap from one project, 2026-12-15: one setup file shared by every
// project, so the node project loads DOM matchers for files that never render.
// `check` only reads this config; nothing here is run.
export default {
  test: {
    setupFiles: ['./src/setup.mjs'],
    projects: [
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['src/*.dom.test.mjs'],
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/*.node.test.mjs'],
        },
      },
    ],
  },
}
