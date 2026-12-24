import type { Server } from 'node:http'
import { createServer } from 'node:http'

const FORM =
  '<form method="post" action="/session"><label>Email <input type="email" name="email"></label><label>Password <input type="password" name="password"></label><button type="submit">Sign in</button></form>'

// What a single-page application does: it asks, and leaves the form where it is.
const STAYS = `<script>
  document.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault()
    fetch('/session', { method: 'POST' })
  })
</script>`

// The form gives way to a message while the answer is on its way.
const COMES_BACK = `<script>
  document.querySelector('form').addEventListener('submit', async (event) => {
    event.preventDefault()
    const form = event.target
    form.hidden = true
    await fetch('/session', { method: 'POST' })
    form.hidden = false
  })
</script>`

const SCRIPTS = { document: '', stays: STAYS, 'comes-back': COMES_BACK }

export type LoginSite = {
  server: Server
  /** How many times credentials were sent. */
  attempts: () => number
}

/** A private site that refuses every sign-in, by the way its form is sent. */
export const loginSite = (form: keyof typeof SCRIPTS): LoginSite => {
  let attempts = 0
  const page = `<!doctype html><html lang="en"><title>Sign in</title><main>${FORM}</main>${SCRIPTS[form]}</html>`
  const server = createServer((request, response) => {
    if (request.method === 'POST') {
      attempts += 1
      setTimeout(() => {
        response.writeHead(422, { 'content-type': 'text/html' })
        response.end(page)
      }, 700)
      return
    }
    if (request.url === '/login') {
      response.writeHead(200, { 'content-type': 'text/html' })
      response.end(page)
      return
    }
    response.writeHead(302, { location: '/login' })
    response.end()
  })
  return { server, attempts: () => attempts }
}
