import { createBrowserFailureSender } from './createBrowserFailureSender'

/** Reports the errors and promise rejections nothing on the page handled. */
export function watchBrowserFailures(): void {
  const send = createBrowserFailureSender()
  globalThis.addEventListener('error', (event) => {
    void send(event.error)
  })
  globalThis.addEventListener('unhandledrejection', (event) => {
    void send(event.reason)
  })
}
