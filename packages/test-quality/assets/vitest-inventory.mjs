// Run with node in the audited project's root. Loads the project's own vitest
// config through the vitest node API and prints one JSON array: every test
// file the suite would run, with the project that runs it, that project's
// environment and its setup files. Nothing is executed. A file listed twice
// runs twice. An environment as the first argument is passed on the way
// `vitest --environment <name>` does, which projects do not inherit.
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { argv, cwd, env, exit, stdout } from 'node:process'
import { pathToFileURL } from 'node:url'

// The vitest CLI sets these before it loads the config and createVitest does
// not; a config that asks for them would describe another suite without them.
env.TEST = 'true'
env.VITEST = 'true'
env.NODE_ENV ??= 'test'

/** Closes vitest, but like `vitest run` waits no longer than its timeout. */
const closeWithinTimeout = async () => {
  let timer
  await Promise.race([
    vitest.close(),
    new Promise((resolve) => {
      timer = setTimeout(resolve, vitest.config.teardownTimeout)
    }),
  ])
  clearTimeout(timer)
}

const require = createRequire(join(cwd(), 'package.json'))
const { createVitest } = await import(
  pathToFileURL(require.resolve('vitest/node')).href
)
const vitest = await createVitest(
  'test',
  { watch: false, ...(argv[2] && { environment: argv[2] }) },
  {},
  {},
)
let files
try {
  const specifications = await vitest.globTestSpecifications()
  files = specifications.map((specification) => {
    const { config, name } = specification.project
    const coverage = config.coverage ?? vitest.config.coverage
    const reporters = coverage.reporter ?? vitest.config.coverage.reporter
    return {
      file: specification.moduleId,
      project: name,
      // Browser instances of one project are clones of a parent project.
      ...(config.browser?.enabled && {
        browserParent: specification.project._parent?.name ?? '',
      }),
      environment: config.browser?.enabled ? 'browser' : config.environment,
      setupFiles: config.setupFiles ?? [],
      coverage: {
        provider: coverage.provider,
        enabled: coverage.enabled,
        reporters: (Array.isArray(reporters) ? reporters : [reporters]).map(
          (entry) => (Array.isArray(entry) ? entry[0] : entry),
        ),
      },
    }
  })
} finally {
  await closeWithinTimeout()
}
// Whatever the config left open (a timer, a watcher, a socket) would keep this
// process alive, so it exits itself once the whole line is through the pipe.
stdout.write(`${JSON.stringify(files)}\n`, () => {
  exit()
})
