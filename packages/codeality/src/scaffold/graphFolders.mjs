// The folders a project of each framework keeps source in. `lib` is left out
// elsewhere: a library without a framework often builds into it.
export const GRAPH_FOLDERS = {
  nextjs: ['app', 'pages', 'src', 'components', 'lib'],
  nuxt: [
    'app',
    'server',
    'shared',
    'pages',
    'components',
    'composables',
    'layouts',
    'middleware',
    'plugins',
    'utils',
  ],
  default: ['src', 'app', 'server'],
}
