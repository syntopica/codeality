// No projects: `--environment node` reaches every file, so the rerun decides.
export default {
  test: { environment: 'jsdom', include: ['src/**/*.test.mjs'] },
}
