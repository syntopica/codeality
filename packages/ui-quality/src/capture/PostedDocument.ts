import type { Page, Response } from 'playwright'

/**
 * Watches whether the document on screen is itself the answer to a form's
 * POST. A server that accepts a sign-in redirects; one that refuses it can
 * answer with the form again, at another address.
 */
export class PostedDocument {
  private posted = false

  private readonly page: Page

  constructor(page: Page) {
    this.page = page
    page.on('response', this.read)
  }

  get shown(): boolean {
    return this.posted
  }

  private readonly read = (response: Response): void => {
    const request = response.request()
    if (request.isNavigationRequest() && !request.frame().parentFrame())
      this.posted = request.method() === 'POST'
  }

  dispose(): void {
    this.page.off('response', this.read)
  }
}
