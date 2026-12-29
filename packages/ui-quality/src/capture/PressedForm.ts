import type { SubmittedForm } from '@/capture/SubmittedForm.js'

/** A form just pressed: its button may have no box, and the screen may move on. */
export type PressedForm = Omit<SubmittedForm, 'button'> & {
  button: SubmittedForm['button'] | null
  url: string
}
