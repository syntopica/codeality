/** The one route a short file name stands for: `/admin/inbox` for `admin_inbox`. */
export const routeOfFileName = (name: string): string =>
  name === 'root'
    ? '/'
    : `/${name.replace(/_html$/, '.html').replaceAll('_', '/')}`
