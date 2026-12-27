import type { ElementBox } from '@/model/ElementBox.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { isPageOverlay } from '@/rules/isPageOverlay.js'

/**
 * The modal dialogs open at the same time, alert dialogs aside. A wrapper and
 * its panel that both say `aria-modal` are one dialog. Several libraries
 * declare only the role, which a popover also has, so undeclared dialogs count
 * when two overlays cover the page.
 */
export const stackedModalsOf = (snapshot: PageSnapshot): ElementBox[] => {
  const { elements } = snapshot
  const dialogs = elements.filter(
    (box) => box.isDialog && box.role !== 'alertdialog',
  )
  const declared = dialogs.filter((box) => box.isModal === true)
  if (declared.length > 0)
    return declared.filter(
      (outer) =>
        !declared.some(
          (inner) =>
            inner.tag !== 'dialog' &&
            ancestorsOf(inner, elements).includes(outer),
        ),
    )
  const overlays = elements.filter((box) => isPageOverlay(box, snapshot))
  return overlays.length > 1 ? dialogs : []
}
