import type { Server } from 'node:http'
import { createServer } from 'node:http'

const FORM =
  '<label>Email <input type="email" name="email"></label><label>Password <input type="password" name="password"></label><button>Save</button>'
const page = (body: string): string =>
  `<!doctype html><html lang="en"><title>Members</title><main>${body}</main></html>`

export type MembersSite = {
  server: Server
  /** Every POST received, by path. */
  posts: string[]
  /** Every private page shown to a signed-in reader, by path. */
  shown: string[]
  /** The one session cookie the server accepts; change it to expire them all. */
  session: string
  /** Which request after a sign-in, from 1, still finds no session; 0 for none. */
  missedRead: number
}

/** A site whose private pages redirect to `/login` until a form signs in. */
export const membersSite = (): MembersSite => {
  let readsSinceLogin = 0
  const server = createServer((request, response) => {
    const path = request.url ?? ''
    const hasSession = request.headers.cookie === `sid=${site.session}`
    if (hasSession) readsSinceLogin += 1
    const signedIn = hasSession && readsSinceLogin !== site.missedRead
    response.setHeader('content-type', 'text/html')
    if (request.method === 'POST') {
      site.posts.push(path)
      readsSinceLogin = 0
      response.writeHead(303, {
        location: '/private',
        'set-cookie': `sid=${site.session}`,
      })
      response.end()
      return
    }
    if (path === '/login') {
      response.end(page(`<form method="post">${FORM}</form>`))
      return
    }
    if (!signedIn) {
      response.writeHead(302, { location: '/login' })
      response.end()
      return
    }
    site.shown.push(path)
    response.end(
      page(
        path === '/users/new'
          ? `<h1>New user</h1><form method="post" action="/users">${FORM}</form>`
          : '<h1>Private</h1>',
      ),
    )
  })
  const site: MembersSite = {
    server,
    posts: [],
    shown: [],
    session: 'first',
    missedRead: 0,
  }
  return site
}
