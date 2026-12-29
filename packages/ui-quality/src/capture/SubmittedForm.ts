import type { ElementRect } from '@/model/ElementRect.js'

/** A submitted form as it was before: its name, the page's lines and where its button was. */
export type SubmittedForm = {
  subject: string
  before: string[]
  button: ElementRect
}
