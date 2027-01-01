import { tapOcclusionFields } from '../src/capture/tapOcclusionFields.js'

import { accessibleNameOf } from './probe/accessibleNameOf.js'
import { clippingAncestorIds } from './probe/clippingAncestorIds.js'
import { disclosureSelectors } from './probe/disclosureSelectors.js'
import { isInertTarget } from './probe/isInertTarget.js'
import { isNativeDropdown } from './probe/isNativeDropdown.js'
import { layoutSizeOf } from './probe/layoutSizeOf.js'
import { markDropdownsWithoutSearch } from './probe/markDropdownsWithoutSearch.js'
import { namesSearch } from './probe/namesSearch.js'
import { paintsInShadow } from './probe/paintsInShadow.js'
import { pseudoTapBox } from './probe/pseudoTapBox.js'
import { rootColorSchemeOf } from './probe/rootColorSchemeOf.js'
import { stickyTapCover } from './probe/stickyTapCover.js'
import { svgColorsOf } from './probe/svgColorsOf.js'
import { svgNameOf } from './probe/svgNameOf.js'
import { usedColorOf } from './probe/usedColorOf.js'

// Serialises the measurements used by the UI-quality rules. The browser
// module is bundled as a self-contained IIFE; its default export keeps the
// synchronous main-selector contract used by every capture.
export default (mainSelector) => {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const colorCache = new Map()

  // The canvas serialises an sRGB colour as #rrggbb or rgba(r, g, b, a) with
  // its channels intact. A painted pixel is stored premultiplied, so reading
  // one back at 6% alpha moves #1e3a8a to #223388: the serialised form is used
  // whenever there is one.
  const SERIALISED_RGBA = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/
  const serialisedRgba = (style) => {
    if (/^#[\da-f]{6}$/.test(style))
      return [1, 3, 5].map((i) => parseInt(style.slice(i, i + 2), 16)).concat(1)
    const match = SERIALISED_RGBA.exec(style)
    return match ? match.slice(1).map(Number) : null
  }

  const paintPixel = (style) => {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = style
    context.fillRect(0, 0, 1, 1)
    return context.getImageData(0, 0, 1, 1).data
  }

  // Any CSS colour, oklch and color-mix included, resolved to sRGB bytes by
  // painting one pixel: computed styles may keep the authored colour space.
  const toRgba = (value) => {
    if (!value || !CSS.supports('color', value)) return null
    if (colorCache.has(value)) return colorCache.get(value)
    context.fillStyle = value
    const serialised = serialisedRgba(context.fillStyle)
    if (serialised) {
      serialised[3] = Math.round(serialised[3] * 100) / 100
      colorCache.set(value, serialised)
      return serialised
    }
    // Outside sRGB (Tailwind's color-mix lands in oklab) the pixel is the
    // only reader, so the channels are painted opaque and the alpha apart.
    const opaque = `rgb(from ${value} r g b / 1)`
    const relative = CSS.supports('color', opaque)
    const [r, g, b, a] = paintPixel(relative ? opaque : value)
    const alpha = relative
      ? paintPixel(`rgb(from ${value} calc(alpha * 255) 0 0 / 1)`)[0]
      : a
    const rgba = [r, g, b, Math.round((alpha / 255) * 100) / 100]
    colorCache.set(value, rgba)
    return rgba
  }

  const SKIP = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'HEAD',
    'META',
    'LINK',
  ])
  const CONTROL_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA'])
  // An open dialog or drawer, native or by its ARIA role.
  const DIALOG =
    'dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]'
  const HIDDEN_INPUTS = new Set([
    'hidden',
    'checkbox',
    'radio',
    'range',
    'color',
    'file',
  ])

  // A box of one pixel or less paints nothing a person can see: it is the
  // screen-reader-only pattern, whose clipping is the point.
  // The same pattern padded past one pixel still paints nothing when its clip
  // has no area: \`clip-path: inset(50%)\`, or \`clip: rect()\` on an absolute
  // box whose edges meet. A clip that leaves an area shows what is in it.
  const hasEmptyClip = (style) => {
    if (style.clipPath.replace(/\s+/g, '') === 'inset(50%)') return true
    if (style.position !== 'absolute' && style.position !== 'fixed')
      return false
    const edges = style.clip.match(/-?[\d.]+/g)
    if (!style.clip.startsWith('rect(') || !edges || edges.length !== 4)
      return false
    const [top, right, bottom, left] = edges.map(Number)
    return right <= left || bottom <= top
  }
  // checkVisibility also sees what the box does not: content inside a closed
  // <details> keeps a layout box but is hidden by content-visibility.
  const isVisible = (element, style, rect) =>
    // Recharts lays out its private width probe far above the document.
    !(element.id === 'recharts_measurement_span' && rect.bottom < 0) &&
    element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
    rect.width > 1 &&
    rect.height > 1 &&
    !hasEmptyClip(style) &&
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    Number(style.opacity) > 0

  // A box of one pixel or less that clips its overflow hides everything in
  // it, however large: a search field parked inside a 1px clipped wrapper
  // until it is opened is not on screen.
  const clipsToPixel = (style, rect) =>
    (rect.width <= 1 || rect.height <= 1) &&
    (style.overflowX !== 'visible' ||
      style.overflowY !== 'visible' ||
      style.clipPath !== 'none' ||
      style.clip !== 'auto')

  const ownText = (element) => {
    let text = ''
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) text += node.textContent
    }
    return text.replace(/\s+/g, ' ').trim()
  }

  const selectorPart = (element) => {
    const tag = element.tagName.toLowerCase()
    if (element.id) return `${tag}#${CSS.escape(element.id)}`
    const classes = [...element.classList]
      .slice(0, 2)
      .map((c) => `.${CSS.escape(c)}`)
    return tag + classes.join('')
  }

  const selectorOf = (element) => {
    const parts = []
    let current = element
    while (current && current !== document.body && parts.length < 4) {
      parts.unshift(selectorPart(current))
      if (current.id) break
      current = current.parentElement
    }
    return parts.join(' > ')
  }

  const isControl = (element) => {
    if (
      element.getAttribute('role') === 'searchbox' ||
      element.getAttribute('role') === 'textbox'
    )
      return true
    if (!CONTROL_TAGS.has(element.tagName)) return false
    return !(element.tagName === 'INPUT' && HIDDEN_INPUTS.has(element.type))
  }

  // Inputs that open the keyboard; buttons and pickers rendered as inputs do not.
  const NON_TYPING_INPUTS = new Set(['button', 'submit', 'reset', 'image'])
  // Chromium serialises the computed `font` shorthand as "" whenever
  // font-feature-settings or font-variation-settings is set, and a canvas
  // given "" keeps its 10px default, so the font is rebuilt from longhands.
  const canvasFontOf = (style) =>
    style.font ||
    `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  // The height of one line of a select's font: Chromium clips the chosen
  // option's text to the content box, so a box shorter than this cuts it.
  // Zero for everything else, whose text wraps or overflows visibly.
  const measure = document.createElement('canvas').getContext('2d')
  const lineBoxOf = (element, style) => {
    if (element.tagName !== 'SELECT' || !measure) return 0
    measure.font = canvasFontOf(style)
    const metrics = measure.measureText('Mg')
    return metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent
  }

  // The width of the placeholder an empty field shows; 0 when it shows none,
  // or when a textarea wraps the whole hint into the lines it has room for.
  const placeholderWidthOf = (element, style) => {
    const placeholder = element.getAttribute('placeholder')
    if (!placeholder || element.value || !measure) return 0
    measure.font = canvasFontOf(style)
    const width = measure.measureText(placeholder).width
    return wrapsIntoView(element, style, width) ? 0 : width
  }

  // Whether a textarea shows a hint of `width` px by wrapping it. Breaking at
  // words wastes the end of each line, so one line more than the area needs
  // must fit.
  const wrapsIntoView = (element, style, width) => {
    if (element.tagName !== 'TEXTAREA' || !style.whiteSpace.endsWith('wrap'))
      return false
    const room =
      element.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight)
    const height =
      element.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom)
    const lineHeight = lineHeightOf(style)
    if (room <= 0 || lineHeight <= 0) return false
    return (Math.ceil(width / room) + 1) * lineHeight <= height
  }

  // Which icon an svg draws, whatever its size or classes: its markup with
  // the presentational attributes removed, hashed (djb2).
  const NOISE = [
    'class',
    'style',
    'width',
    'height',
    'id',
    'aria-hidden',
    'focusable',
    'role',
  ]
  const svgDigestOf = (element) => {
    if (element.tagName.toLowerCase() !== 'svg') return ''
    const copy = element.cloneNode(true)
    for (const node of [copy, ...copy.querySelectorAll('*')])
      for (const name of NOISE) node.removeAttribute(name)
    let hash = 5381
    for (const char of copy.outerHTML.replace(/\s+/g, ' '))
      hash = ((hash * 33) ^ char.charCodeAt(0)) >>> 0
    return hash.toString(16)
  }
  // Whether an svg's first shape is filled or only stroked: a solid glyph or
  // an outline one.
  const SHAPES = 'path, circle, rect, ellipse, line, polyline, polygon'
  const svgPaintOf = (element) => {
    if (element.tagName.toLowerCase() !== 'svg') return ''
    const shape = element.querySelector(SHAPES)
    if (!shape) return ''
    const painted = getComputedStyle(shape)
    if (painted.fill !== 'none') return 'fill'
    return painted.stroke !== 'none' ? 'stroke' : ''
  }

  // The widest blur of the visible outer shadows: 3px for Tailwind's
  // shadow-sm, 6px and up from shadow-md. Inset and transparent layers paint
  // no elevation.
  const SHADOW_LAYERS = /,(?![^(]*\))/
  const SHADOW_COLOR =
    /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)|#[\da-f]+/i
  const shadowBlurOf = (style) => {
    if (style.boxShadow === 'none') return 0
    let widest = 0
    for (const layer of style.boxShadow.split(SHADOW_LAYERS)) {
      if (layer.includes('inset')) continue
      const color = layer.match(SHADOW_COLOR)
      const rgba = color ? toRgba(color[0]) : null
      if (!rgba || rgba[3] === 0) continue
      const lengths = layer.replace(SHADOW_COLOR, '').match(/-?[\d.]+px/g) ?? []
      widest = Math.max(widest, parseFloat(lengths[2] ?? '0'))
    }
    return widest
  }

  // Every layer of a box or text shadow as its offsets, blur, spread and
  // colour; transparent layers paint nothing and are left out. A text shadow
  // has no spread, so its lengths stop at the blur.
  const MAX_SHADOW_LAYERS = 4
  const shadowLayersOf = (value) => {
    if (value === 'none') return []
    const layers = []
    for (const layer of value
      .split(SHADOW_LAYERS)
      .slice(0, MAX_SHADOW_LAYERS)) {
      const color = layer.match(SHADOW_COLOR)
      const rgba = color ? toRgba(color[0]) : null
      if (!rgba || rgba[3] === 0) continue
      const lengths = (
        layer.replace(SHADOW_COLOR, '').match(/-?[\d.]+px/g) ?? []
      ).map(parseFloat)
      layers.push({
        x: lengths[0] ?? 0,
        y: lengths[1] ?? 0,
        blur: lengths[2] ?? 0,
        spread: lengths[3] ?? 0,
        inset: layer.includes('inset'),
        color: rgba,
      })
    }
    return layers
  }

  // The colour stops of the gradients painted as a background, any colour
  // space; an image or a plain fill has none.
  const GRADIENT_COLOR =
    /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\((?:[^()]|\([^()]*\))*\)|#[\da-f]{3,8}\b/gi
  const MAX_GRADIENT_STOPS = 12
  const gradientStopsOf = (style) => {
    if (!style.backgroundImage.includes('gradient(')) return []
    return (style.backgroundImage.match(GRADIENT_COLOR) ?? [])
      .slice(0, MAX_GRADIENT_STOPS)
      .map(toRgba)
      .filter((rgba) => rgba !== null)
  }

  // The line height in px; `normal` is the font's own ascent plus descent,
  // which is what the browser lays a line out with.
  const lineHeightOf = (style) => {
    if (style.lineHeight !== 'normal') return parseFloat(style.lineHeight)
    if (!measure) return 0
    measure.font = canvasFontOf(style)
    const metrics = measure.measureText('Mg')
    return (
      Math.round(
        (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent) * 10,
      ) / 10
    )
  }

  // Whether every digit of the element's font takes one width, so a column
  // of numbers lines up: `tabular-nums`, or a font whose figures are tabular
  // unless told otherwise. The canvas ignores font-variant-numeric, so an
  // explicit `proportional-nums` or a "tnum" feature is read from the style.
  const tabularCache = new Map()
  const tabularDigitsOf = (style) => {
    const variant = style.fontVariantNumeric
    if (variant.includes('tabular-nums')) return true
    if (/"tnum"(?! 0)/.test(style.fontFeatureSettings)) return true
    if (variant.includes('proportional-nums') || !measure) return false
    const font = canvasFontOf(style)
    if (tabularCache.has(font)) return tabularCache.get(font)
    measure.font = font
    const narrow = measure.measureText('1111111111').width
    const wide = measure.measureText('0000000000').width
    const tabular = Math.abs(narrow - wide) < 0.5
    tabularCache.set(font, tabular)
    return tabular
  }

  // How many lines the element's own text is laid out on: the distinct tops
  // of its text fragments. Zero when it has no text of its own.
  // The horizontal extent of the glyphs is read from the same fragments.
  const range = document.createRange()
  const textLayoutOf = (element) => {
    const tops = []
    let left = Infinity
    let right = -Infinity
    let firstLineCenterY = null
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue
      range.selectNodeContents(node)
      for (const rect of range.getClientRects()) {
        if (rect.width === 0) continue
        if (firstLineCenterY === null && rect.height > 0)
          firstLineCenterY = rect.top + rect.height / 2 + window.scrollY
        left = Math.min(left, rect.left)
        right = Math.max(right, rect.right)
        if (!tops.some((top) => Math.abs(top - rect.top) < rect.height / 2))
          tops.push(rect.top)
      }
    }
    return {
      lines: tops.length,
      firstLineCenterY,
      left: tops.length ? Math.round(left + window.scrollX) : 0,
      right: tops.length ? Math.round(right + window.scrollX) : 0,
    }
  }

  // How many digit widths (the CSS `ch`) a wrapped text's line is allowed to
  // run: its content box over the width of a zero in its font. Zero for
  // text on one line, which has no measure to speak of.
  const zeroWidthCache = new Map()
  const measureChOf = (style, contentWidth, lines) => {
    if (lines < 2 || !measure || contentWidth <= 0) return 0
    const font = canvasFontOf(style)
    if (!zeroWidthCache.has(font)) {
      measure.font = font
      zeroWidthCache.set(font, measure.measureText('0').width)
    }
    const zero = zeroWidthCache.get(font)
    return zero > 0 ? Math.round((contentWidth / zero) * 10) / 10 : 0
  }

  const signatureOf = (element) =>
    [element.tagName.toLowerCase(), ...[...element.classList].sort()].join('.')

  const isTextEntry = (element) => {
    if (element.isContentEditable)
      return !element.parentElement || !element.parentElement.isContentEditable
    if (element.tagName === 'TEXTAREA' || element.tagName === 'SELECT')
      return true
    if (element.tagName !== 'INPUT') return false
    return (
      !HIDDEN_INPUTS.has(element.type) && !NON_TYPING_INPUTS.has(element.type)
    )
  }

  // Every CSS background image a visible element asks for, as the absolute
  // address the computed style resolves it to; data: URLs never fail.
  const BACKGROUND_URL = /url\("([^"]+)"\)/g
  const MAX_BACKGROUNDS = 200
  const backgroundImages = []
  const recordBackgrounds = (element, style) => {
    if (backgroundImages.length >= MAX_BACKGROUNDS) return
    for (const [, url] of style.backgroundImage.matchAll(BACKGROUND_URL)) {
      if (url.startsWith('data:')) continue
      backgroundImages.push({
        url,
        signature: signatureOf(element),
        selector: selectorOf(element),
      })
    }
  }

  // What a thumb hits: links, buttons, ARIA widgets and the non-typing inputs.
  // Text fields have their own rules, and a disabled control is not hit.
  const TAPPABLE =
    'a[href], button, summary, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="radio"], [role="switch"], input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"], input[type="reset"], input[type="image"]'
  // The box a tap lands in: the element's own, its labels' (a checkbox is
  // hit through its label), and the absolutely positioned ::before and
  // ::after that extend a small control's hit area.
  const tapAreaOf = (element, style, rect) => {
    const box = {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
    }
    const grow = (left, top, width, height) => {
      box.left = Math.min(box.left, left)
      box.top = Math.min(box.top, top)
      box.right = Math.max(box.right, left + width)
      box.bottom = Math.max(box.bottom, top + height)
    }
    for (const label of element.labels ?? []) {
      const own = label.getBoundingClientRect()
      // A hidden label measures as a point at the page's corner.
      if (own.width === 0 || own.height === 0) continue
      grow(own.left, own.top, own.width, own.height)
    }
    for (const pseudo of ['::before', '::after']) {
      const area = pseudoTapBox(element, style, rect, pseudo)
      if (area) grow(...area)
    }
    return [box.right - box.left, box.bottom - box.top]
  }

  // The top-left corner radius in px; a percentage is of the box's width.
  const radiusOf = (style, rect) => {
    const value = style.borderTopLeftRadius
    const length = parseFloat(value) || 0
    return value.endsWith('%')
      ? Math.round((length * rect.width) / 100)
      : length
  }

  // The computed `max-width` as a border-box length in px; null for `none`,
  // a percentage or any other non-length value.
  const maxWidthOf = (style) => {
    if (!style.maxWidth.endsWith('px')) return null
    const cap = parseFloat(style.maxWidth)
    if (style.boxSizing === 'border-box') return cap
    return (
      cap +
      parseFloat(style.paddingLeft) +
      parseFloat(style.paddingRight) +
      parseFloat(style.borderLeftWidth) +
      parseFloat(style.borderRightWidth)
    )
  }

  // What a visitor can operate or that a screen reader announces as a
  // control: a click handler on anything else has no keyboard or role.
  const INTERACTIVE = [
    'a[href]',
    'area[href]',
    'button',
    'label',
    'summary',
    'input',
    'select',
    'textarea',
    'option',
    ...[
      'button',
      'link',
      'tab',
      'menuitem',
      'menuitemcheckbox',
      'menuitemradio',
      'checkbox',
      'radio',
      'switch',
      'option',
      'treeitem',
      'combobox',
      'textbox',
      'slider',
    ].map((role) => `[role="${role}"]`),
  ].join(', ')
  const MS_PER_SECOND = 1000
  const LAYOUT_PROPERTY = /^(width|height|top|left|margin(-.*)?|padding(-.*)?)$/
  // The transitions that animate layout, and the longest one, in ms. A
  // transition list pairs each property with a duration, repeating the
  // durations when there are fewer of them.
  const transitionsOf = (style) => {
    const durations = style.transitionDuration.split(',').map((value) => {
      const length = parseFloat(value)
      return value.trim().endsWith('ms') ? length : length * MS_PER_SECOND
    })
    let layout = false
    let longest = 0
    style.transitionProperty.split(',').forEach((property, index) => {
      const ms = durations[index % durations.length] || 0
      if (ms <= 0) return
      layout ||= LAYOUT_PROPERTY.test(property.trim())
      longest = Math.max(longest, ms)
    })
    return { layout, longest }
  }

  // A field's visible name: a label with text that paints, or an
  // aria-labelledby that points at some. aria-label alone is for a screen
  // reader; a sighted person reads the placeholder until they type.
  const paints = (node) => {
    const box = node.getBoundingClientRect()
    return (
      box.width > 1 &&
      box.height > 1 &&
      node.checkVisibility({ checkVisibilityCSS: true }) &&
      node.textContent.trim() !== ''
    )
  }
  const hasVisibleLabel = (element) => {
    if ([...(element.labels ?? [])].some(paints)) return true
    const named = (element.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id))
    return named.some((node) => node && paints(node))
  }

  const ids = new Map()
  const modalOpen =
    document.querySelector('[aria-modal="true"], dialog:modal') !== null
  const elements = []
  // Elements with text of their own, for the occlusion pass once every
  // element has an id.
  const texted = []
  const main = document.querySelector(mainSelector || 'main')
  // The page-level header: a <header> outside any sectioning element, which
  // the HTML accessibility mapping exposes as the banner landmark.
  const banner =
    document.querySelector('[role="banner"]') ||
    [...document.querySelectorAll('header')].find(
      (header) => !header.closest('article, aside, main, nav, section'),
    )

  const pixelClips = new Set()
  for (const element of document.body.querySelectorAll('*')) {
    if (SKIP.has(element.tagName)) continue
    if (element.closest('svg') && element.tagName.toLowerCase() !== 'svg')
      continue
    if (pixelClips.has(element.parentElement)) {
      pixelClips.add(element)
      continue
    }
    const style = getComputedStyle(element)
    const rect = element.getBoundingClientRect()
    if (!isVisible(element, style, rect)) {
      if (clipsToPixel(style, rect)) pixelClips.add(element)
      continue
    }
    const text = ownText(element)
    let parent = element.parentElement
    while (parent && !ids.has(parent)) parent = parent.parentElement
    const id = elements.length
    ids.set(element, id)
    if (text) texted.push(element)
    const layout = text
      ? textLayoutOf(element)
      : { lines: 0, left: 0, right: 0, firstLineCenterY: null }
    const contentWidth =
      element.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight)
    const tappable = element.matches(TAPPABLE)
    const transitions = transitionsOf(style)
    const pointer = style.cursor === 'pointer'
    const [tapWidth, tapHeight] = tappable
      ? tapAreaOf(element, style, rect)
      : [0, 0]
    if (style.backgroundImage.includes('url('))
      recordBackgrounds(element, style)
    elements.push({
      id,
      parent: parent ? ids.get(parent) : null,
      tag: element.tagName.toLowerCase(),
      signature: signatureOf(element),
      selector: selectorOf(element),
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      ...(element.matches('button, [role="button"]')
        ? {
            buttonRect: {
              x: rect.left + window.scrollX,
              y: rect.top + window.scrollY,
              width: rect.width,
              height: rect.height,
            },
          }
        : {}),
      text: text.slice(0, 80),
      textLength: text.length,
      textTail: text.slice(-3),
      color: toRgba(style.color),
      backgroundColor: toRgba(style.backgroundColor),
      hasBackgroundImage: style.backgroundImage !== 'none',
      disabled:
        element.matches(':disabled') ||
        element.getAttribute('aria-disabled') === 'true',
      borderWidths: [
        parseFloat(style.borderTopWidth),
        parseFloat(style.borderRightWidth),
        parseFloat(style.borderBottomWidth),
        parseFloat(style.borderLeftWidth),
      ],
      borderColors: [
        toRgba(style.borderTopColor),
        toRgba(style.borderRightColor),
        toRgba(style.borderBottomColor),
        toRgba(style.borderLeftColor),
      ],
      overflowX: style.overflowX,
      overflowY: style.overflowY,
      position: style.position,
      insetTop: parseFloat(style.top) || 0,
      flexWrap: style.flexWrap,
      textOverflow: style.textOverflow,
      lineClamp: Math.max(0, parseInt(style.webkitLineClamp, 10) || 0),
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      contentHeight:
        element.clientHeight -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom),
      lineBoxHeight: lineBoxOf(element, style),
      contentWidth,
      placeholderWidth: placeholderWidthOf(element, style),
      transitionAll:
        style.transitionProperty.split(',').some((p) => p.trim() === 'all') &&
        style.transitionDuration.split(',').some((d) => parseFloat(d) > 0),
      svgDigest: svgDigestOf(element),
      svgPaint: svgPaintOf(element),
      svgColors: svgColorsOf(element, toRgba),
      svgName: svgNameOf(element),
      shadowBlur: shadowBlurOf(style),
      isControl: isControl(element),
      fontSize: parseFloat(style.fontSize),
      lineHeight: lineHeightOf(style),
      letterSpacing:
        style.letterSpacing === 'normal' ? 0 : parseFloat(style.letterSpacing),
      fontWeight: Number(style.fontWeight),
      fontFamily: style.fontFamily
        .split(',')[0]
        .replace(/["']/g, '')
        .trim()
        .toLowerCase()
        .slice(0, 40),
      fontVariantNumeric: style.fontVariantNumeric,
      tabularDigits: text ? tabularDigitsOf(style) : false,
      textAlign: style.textAlign,
      textTransform: style.textTransform,
      lines: layout.lines,
      firstTextLineCenterY: layout.firstLineCenterY,
      textLeft: layout.left,
      textRight: layout.right,
      measureCh: measureChOf(style, contentWidth, layout.lines),
      display: style.display,
      tappable,
      inert: tappable && isInertTarget(element, style, modalOpen),
      tapWidth: Math.round(tapWidth),
      tapHeight: Math.round(tapHeight),
      ...tapOcclusionFields(
        tappable ? stickyTapCover(element, rect) : undefined,
      ),
      borderRadius: radiusOf(style, rect),
      padding: [
        parseFloat(style.paddingTop),
        parseFloat(style.paddingRight),
        parseFloat(style.paddingBottom),
        parseFloat(style.paddingLeft),
      ],
      margin: [
        parseFloat(style.marginTop) || 0,
        parseFloat(style.marginRight) || 0,
        parseFloat(style.marginBottom) || 0,
        parseFloat(style.marginLeft) || 0,
      ],
      maxWidth: maxWidthOf(style),
      gap: [parseFloat(style.rowGap) || 0, parseFloat(style.columnGap) || 0],
      placeholder:
        (element.getAttribute('placeholder') ?? '').trim() !== '' &&
        (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA'),
      searchHint: namesSearch(element),
      inputType:
        element.tagName === 'INPUT'
          ? element.type
          : element.tagName === 'TEXTAREA'
            ? 'textarea'
            : '',
      // A single-line select whose arrow the engine paints: Chromium draws it
      // about 2px inside the border whatever padding-right says.
      nativeCaret:
        isNativeDropdown(element) &&
        style.appearance !== 'none' &&
        style.appearance !== 'base-select',
      visibleLabel:
        (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') &&
        hasVisibleLabel(element),
      hasTitle: (element.getAttribute('title') ?? '').trim() !== '',
      marksCurrent:
        element.getAttribute('aria-selected') === 'true' ||
        !['', 'false', null].includes(element.getAttribute('aria-current')),
      datetime: element.tagName === 'TIME' && element.hasAttribute('datetime'),
      blursBackdrop: style.backdropFilter.includes('blur('),
      zIndex: style.zIndex === 'auto' ? null : parseInt(style.zIndex, 10),
      live:
        element.getAttribute('role') === 'log' ||
        (element.hasAttribute('aria-live') &&
          element.getAttribute('aria-live') !== 'off'),
      clipsText:
        style.backgroundClip === 'text' ||
        style.webkitBackgroundClip === 'text',
      hasGradient: style.backgroundImage.includes('gradient('),
      gradientStops: gradientStopsOf(style),
      boxShadows: shadowLayersOf(style.boxShadow),
      textShadows: shadowLayersOf(style.textShadow),
      cursor: style.cursor,
      role: (element.getAttribute('role') ?? '').trim().toLowerCase(),
      semantic: pointer && element.closest(INTERACTIVE) !== null,
      wrapsInteractive: pointer && element.querySelector(INTERACTIVE) !== null,
      layoutTransition: transitions.layout,
      transitionMs: Math.round(transitions.longest),
      isTextEntry: isTextEntry(element),
      isDialog: element.matches(DIALOG),
      // Modal: aria-modal, or a <dialog> shown with showModal(); the page under it is inert.
      isModal:
        element.matches('[aria-modal="true"]') ||
        (element.tagName === 'DIALOG' && element.matches(':modal')),
      label: (element.getAttribute('aria-label') ?? '').trim().slice(0, 80),
      ...(tappable && { accessibleName: accessibleNameOf(element) }),
      expandable: element.hasAttribute('aria-expanded'),
      isMain: element === main,
      ...(element === main && { paintsInShadow: paintsInShadow(main) }),
      isBanner: element === banner,
      occluder: null,
      ...(style.position === 'absolute' && {
        clippingAncestors: clippingAncestorIds(element, ids),
      }),
    })
  }

  markDropdownsWithoutSearch(elements, ids)

  // What paints on top of each text: the element hit at the centre of its
  // first line. Only texts on screen, hit-testable and not scrolled out of a
  // clipping ancestor are sampled, at most MAX_OCCLUSION_SAMPLES of them.
  const MAX_OCCLUSION_SAMPLES = 400
  const insideClips = (element, x, y) => {
    for (let box = element.parentElement; box; box = box.parentElement) {
      const style = getComputedStyle(box)
      if (style.overflowX === 'visible' && style.overflowY === 'visible')
        continue
      const rect = box.getBoundingClientRect()
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)
        return false
    }
    return true
  }
  const textCentreOf = (element) => {
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue
      range.selectNodeContents(node)
      const rect = range.getClientRects()[0]
      if (rect) return [rect.left + rect.width / 2, rect.top + rect.height / 2]
    }
    return null
  }
  // The centre of an element's first line when it can be hit-tested there:
  // on screen, not `pointer-events: none`, not scrolled out of a clip.
  const samplePointOf = (element) => {
    if (getComputedStyle(element).pointerEvents === 'none') return null
    const centre = textCentreOf(element)
    if (!centre) return null
    const [x, y] = centre
    if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight)
      return null
    return insideClips(element, x, y) ? centre : null
  }
  const occluderOf = (element, [x, y]) => {
    const hit = document.elementFromPoint(x, y)
    if (!hit || hit.contains(element) || element.contains(hit)) return null
    // An svg's shapes are not walked; an invisible overlay paints nothing.
    return ids.get(hit.closest('svg') ?? hit) ?? null
  }
  let samples = 0
  for (const element of texted) {
    if (samples >= MAX_OCCLUSION_SAMPLES) break
    const point = samplePointOf(element)
    if (!point) continue
    samples += 1
    elements[ids.get(element)].occluder = occluderOf(element, point)
  }

  // Text in the main region that is laid out but painted invisible: opacity
  // 0 or visibility hidden, the mark of a reveal animation that never ran.
  // What is closed on purpose (a collapsed <details>, `hidden`, `inert`,
  // `aria-hidden`) is left out of both counts, and so is `display: none`.
  const AT_REST_EXEMPT =
    'details:not([open]) > :not(summary), [hidden], [inert], [aria-hidden="true"]'
  const hiddenTextOf = (root) => {
    const counts = { total: 0, hidden: 0, selector: '' }
    if (!root) return counts
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const length = node.textContent.replace(/\s+/g, '').length
      const parent = node.parentElement
      if (length === 0 || !parent || SKIP.has(parent.tagName)) continue
      if (parent.closest(AT_REST_EXEMPT) || !parent.checkVisibility()) continue
      counts.total += length
      if (
        parent.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      )
        continue
      counts.hidden += length
      if (!counts.selector) counts.selector = selectorOf(parent)
    }
    return counts
  }

  // Whether an image or video failed: an image that finished loading with no
  // pixels, one with no source at all (a lazy loader's `data-src` aside), or
  // a video the browser could not play.
  const isBroken = (media) => {
    if (media.tagName === 'VIDEO')
      return media.error !== null || media.networkState === 3
    if (media.complete && media.currentSrc && media.naturalWidth === 0)
      return true
    return (
      !media.currentSrc &&
      !(media.getAttribute('src') ?? '').trim() &&
      !media.hasAttribute('srcset') &&
      !media.hasAttribute('data-src') &&
      !media.hasAttribute('data-srcset')
    )
  }

  // Whether the box an image or video takes is known before its file loads.
  // Width and height attributes or an aspect-ratio give it; so do CSS sizes,
  // which a copy without a source shows: it keeps a height only when the
  // stylesheet sets one (a video's default is 300x150 whatever it plays).
  const isSized = (media, style) => {
    if (media.hasAttribute('width') && media.hasAttribute('height')) return true
    if (style.aspectRatio !== 'auto' || style.objectFit !== 'fill') return true
    if (style.position === 'absolute' || style.position === 'fixed') return true
    const copy = media.cloneNode(false)
    for (const name of ['id', 'src', 'srcset', 'poster'])
      copy.removeAttribute(name)
    copy.setAttribute('alt', '')
    // Beside a <picture>, not in it: inside, its sources would load again.
    const anchor =
      media.parentElement?.tagName === 'PICTURE' ? media.parentElement : media
    anchor.after(copy)
    const box = copy.getBoundingClientRect()
    copy.remove()
    if (media.tagName === 'VIDEO')
      return box.width !== 300 || box.height !== 150
    // The height is what moves the content below when the file arrives.
    return box.height > 0
  }

  const MAX_MEDIA = 200
  const media = [...document.body.querySelectorAll('img, video')]
    .filter((element) => element.checkVisibility())
    .slice(0, MAX_MEDIA)
    .map((element) => {
      const broken = isBroken(element)
      return {
        tag: element.tagName.toLowerCase(),
        signature: signatureOf(element),
        selector: selectorOf(element),
        broken,
        sized: broken || isSized(element, getComputedStyle(element)),
      }
    })

  // shadcn/ui keeps a token as its channels alone ("222 47% 11%") and wraps it
  // in hsl() where it is used, so a bare triplet is read as hsl.
  const HSL_TRIPLET = /^-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%(\s*\/\s*[\d.]+%?)?$/
  // Read at the root and again at the main region, which inherits the tokens
  // an app shell around it declares instead of \`:root\`.
  const variables = {}
  for (const scope of [document.documentElement, main]) {
    if (!scope) continue
    const scoped = getComputedStyle(scope)
    const host = scope === main ? main : document.body
    for (const name of scoped) {
      if (!name.startsWith('--')) continue
      const value = scoped.getPropertyValue(name).trim()
      const rgba = toRgba(
        HSL_TRIPLET.test(value) ? `hsl(${value})` : usedColorOf(value, host),
      )
      if (rgba) variables[name] = rgba
    }
  }

  // The walk above starts inside body, so the canvas every fill sits on is
  // read here: html then body, outermost first.
  const rootBackgrounds = [document.documentElement, document.body].map(
    (root) => {
      const computed = getComputedStyle(root)
      return {
        color: toRgba(computed.backgroundColor),
        hasImage: computed.backgroundImage !== 'none',
      }
    },
  )

  // With overflow on <html> too, <body> keeps its own and is what a sticky box
  // sticks to; with it on <body> alone, the window takes it over.
  const setsOverflow = (root, ...allowed) => {
    const { overflowX, overflowY } = getComputedStyle(root)
    return [overflowX, overflowY].some((value) => !allowed.includes(value))
  }
  const bodyTrapsSticky =
    setsOverflow(document.documentElement, 'visible') &&
    setsOverflow(document.body, 'visible', 'clip') &&
    document.body.scrollHeight <= document.body.clientHeight + 2

  // The animations running right now, CSS transitions aside: where they are,
  // what they change, and whether they loop for ever. document.getAnimations()
  // is a state read, so nothing waits on a timer.
  const SCALE = /scale/
  const animationOf = (animation) => {
    const target = animation.effect?.target
    if (!target || animation.constructor.name === 'CSSTransition') return null
    if (animation.playState !== 'running') return null
    const [width, height] = layoutSizeOf(target)
    if (width === 0 && height === 0) return null
    const keyframes = animation.effect.getKeyframes()
    const properties = [
      ...new Set(
        keyframes.flatMap((frame) =>
          Object.keys(frame).filter(
            (key) =>
              !['offset', 'easing', 'composite', 'computedOffset'].includes(
                key,
              ),
          ),
        ),
      ),
    ]
    const timing = animation.effect.getComputedTiming()
    return {
      selector: selectorOf(target),
      signature: signatureOf(target),
      width: Math.round(width),
      height: Math.round(height),
      properties,
      scales:
        properties.includes('scale') ||
        keyframes.some((frame) => SCALE.test(String(frame.transform ?? ''))),
      infinite: timing.iterations === Infinity,
      duration: Number(timing.duration) || 0,
    }
  }
  const animations = document
    .getAnimations()
    .map(animationOf)
    .filter((record) => record !== null)

  // The focus pass reads which element is which from the page.
  window.__uiqIds = ids

  return {
    elements,
    variables,
    rootBackgrounds,
    bodyTrapsSticky,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    documentWidth: document.documentElement.scrollWidth,
    documentHeight: document.documentElement.scrollHeight,
    scrollY: Math.round(window.scrollY),
    rootColorScheme: rootColorSchemeOf(),
    lang: (document.documentElement.lang || '').trim().toLowerCase(),
    bodyFontFamily: getComputedStyle(document.body)
      .fontFamily.split(',')[0]
      .replace(/["']/g, '')
      .trim()
      .toLowerCase()
      .slice(0, 40),
    hasThemeColor: [
      ...document.querySelectorAll('meta[name="theme-color"]'),
    ].some((meta) => {
      const media = meta.getAttribute('media')
      return !media || matchMedia(media).matches
    }),
    media,
    hiddenText: hiddenTextOf(main),
    disclosures: disclosureSelectors(main),
    backgroundImages,
    animations,
  }
}
