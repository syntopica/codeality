# @syntopica/ui-quality

A design gate for rendered web UIs. `codeality-ui check` opens every route you
list in a real browser, at every viewport, in light and in dark, and reports the
defects a person sees at a glance and a code review does not: unreadable text,
text cut mid-word, columns that do not line up, fields glued to their container,
a content column that wastes a wide screen, colours from outside the palette.

It measures rendered pixels and DOM; it does not look at the screen as a whole.
Some rules are accessibility or functional defects (contrast, clipped text, a
form that fails silently); others encode design conventions with numeric
thresholds (corner radius, gradients, palette, eyebrow labels) and are opt-in or
tunable for that reason. Taste, hierarchy and what a screen is missing belong to
the `design-quality` agent skill, which reads this tool's report and screenshots
instead of measuring again.

## Install

```bash
pnpm add -D @syntopica/ui-quality playwright
pnpm exec playwright install chromium
pnpm exec codeality-ui init
```

`init` writes `codeality-ui.json` and adds `/.codeality-ui/` to `.gitignore`.
Playwright 1.57 or later is needed.

## Configure

```json
{
  "baseUrl": "http://localhost:3000",
  "auth": {
    "loginPath": "/auth/login",
    "usernameEnv": "UI_QUALITY_USER",
    "passwordEnv": "UI_QUALITY_PASSWORD"
  },
  "routes": [{ "path": "/admin/inbox", "main": "main" }],
  "viewports": [
    { "width": 1920, "height": 1080 },
    { "width": 390, "height": 844, "mobile": true }
  ],
  "colorSchemes": ["light", "dark"],
  "palette": {
    "variablePrefixes": ["--brand-"],
    "colors": ["#ffffff"],
    "accent": "#2563eb"
  },
  "rules": { "content-width": { "minRatio": 0.8 } },
  "disable": [
    { "rule": "palette", "selector": ".vendor-widget", "reason": "third party" }
  ],
  "axe": { "exclude": ["#vendor-chat"], "timeoutMs": 60000 },
  "initScripts": ["e2e/ipc-stub.js"]
}
```

- `auth` fills a username and password form when a route bounces to `loginPath`,
  so public and private routes can share one run, and keeps the session in
  `.codeality-ui/state.json` for the rest of the run. A sign-in form shown in
  place, with no redirect, is filled only while the run has no session yet: once
  signed in, a page with an email and a password field is a page of the app. The
  exception is that same sign-in form (its fields and button text) coming back
  on a later viewport or scheme, when the app keeps its token somewhere the
  saved state does not reach, such as `sessionStorage`: it is filled again. A
  field with `autocomplete="new-password"` is never taken for a sign-in. The
  credentials come from the environment variables it names, never from the file;
  a missing one fails the run before the browser starts.
- The session a form sign-in leaves is saved with its cookies, `localStorage`
  and IndexedDB. IndexedDB is left out whole when a value in it cannot be
  written to a file, such as a `CryptoKey` or a `Blob`; the later contexts then
  start without it and sign in again if the app needs it.
- `auth.storageState` is for a login no form can perform (a magic link, SSO):
  the path, absolute or from the project root, of a Playwright storageState file
  the project mints with its own setup. It is read as is, no credentials are
  asked for, and a route that still bounces to `loginPath` stops the run with
  exit 2 rather than measuring the login page.
- Each route is measured once its network goes idle, or 5 seconds after the load
  event when a widget (Cloudflare Turnstile, a chat embed) keeps a request open
  for good.
- `routes[].redirectsTo` says that a route leads to another page on purpose, as
  a path or a glob: `"/en"`, `"/orders/*"`. Without it, a route that ends on any
  other path is a `capture-failed` finding that names both, so a private route
  sent to a sign-in page is never measured as itself. The query string and a
  slash at the end do not count, and `auth.loginPath` may be listed as a route.
  A hash counts only under a hash router: when the route or `auth.loginPath` has
  one that starts with `#/` or `#!/`, the hash route is compared too.
- `routes[].main` is the main content region (`main` by default); `waitFor` is a
  selector to wait for before measuring.
- `routes[].localStorage` is written before the route's own scripts run, for an
  app that keeps its current view in client state instead of the URL. Give each
  such route a distinct path, such as `/app?view=sales`. The entries are removed
  before the next route opens, and a key the login state already held gets its
  value back.
- `routes[].click` is a list of Playwright selectors clicked in order after the
  route loads, to measure a tab, drawer or dialog. A selector that matches
  nothing is reported as `click-failed` and the run carries on.
- Each screen also captures up to four visible, enabled disclosure buttons in
  the main region that declare `aria-expanded="false"` and `aria-controls`.
  Codeality reloads the configured route state before opening each one and
  labels its screenshot and findings separately. A button that removes or hides
  itself once pressed counts as open when what it controls shows. Submit
  buttons, links, popup controls and disclosures mounted inside another
  disclosure are skipped. A button whose selector changes with each load, as
  with a random `aria-controls` id, is named by its position (`nth=0`).
- When a list in the main region has a checkbox on two or more rows, all of them
  unticked, the screen is measured again with one row ticked and with three, so
  a selection bar that pushes the page wide is found without `routes[].click`.
  Every rule runs on those states, their findings are labelled `ticked 1 row`
  and `ticked 3 rows`, and the rows are unticked afterwards. Only the checkboxes
  are clicked, never the bar's actions. Writes are kept off the server from the
  first tick until the page is left, so a debounced autosave is stopped too.
  What the page sends over a WebSocket meanwhile is dropped (not the sockets of
  a worker), and a checkbox that sends one, or leaves the page (a change of the
  query alone does not), is a setting, not a selection: its state is not
  reported.
- `stress: true` measures every screen again with extreme values in its data: a
  very long name, an unbroken word, an emoji, an empty value, and a maximum,
  negative and zero amount. Each is written into the first row of every table or
  list in the main region, over its longest text or over its amounts, one
  capture per value. Only the layout rules run on those screens (overflow,
  clipped, cut and overlapping text, row alignment, truncated values), and only
  what the screen does not show with its own data is reported, naming the value.
  It is off by default and takes up to seven more captures per screen. Grids of
  cards built from plain elements are not rewritten, and a page that renders
  again while it is measured puts its own data back.
- `routes[].scroll`, `hover` and `focus` measure a state the page only shows
  after an interaction, applied in that order after the clicks. `scroll` is
  `"bottom"` for the end of the page, or a Playwright selector scrolled into
  view: a sticky call to action that appears on scroll is then measured. `hover`
  and `focus` take one Playwright selector each and act on its first match, so
  `"tbody tr"` shows the hover state of the first row; a focus moved this way
  still matches `:focus-visible`. The screenshot keeps the state instead of
  scrolling back to the top. A selector that matches nothing is reported as
  `click-failed` and the screen is measured as it is. To measure a route both at
  rest and in a state, list it twice under distinct paths, such as `/orders` and
  `/orders?hover`.
- `viewports[].mobile` emulates a phone at that size: touch, a pixel ratio of 3
  and the iPhone Safari user agent, all taken from Playwright's `iPhone 15`
  device. Use it for a mobile site or webview that picks its layout from the
  user agent rather than the width. Reports and screenshots name such a screen
  `390x844 phone`, apart from a desktop window of the same size.
- `viewports[].textScale` multiplies the browser's default font size, as a
  reader who picks larger text does:
  `{ "width": 390, "height": 844, "textScale": 2 }`. Only text sized in rem, em
  or a percentage grows, and every rule then measures the enlarged page. List
  the same viewport without it as well, so `text-scale-ignored` can tell a page
  that does not respond. Reports name such a screen `390x844 text-2x`.
- `palette` is the set of colours a page may show: custom properties on the root
  or the main region whose names start with one of `variablePrefixes`, plus
  literal hex values. Without it the `palette` rule is off. `palette.accent`
  (`#rgb` or `#rrggbb`) names the colour of the one primary action for
  `accent-overuse`; without it that rule takes the most saturated filled button
  for the accent, or the strongest fill on a screen of greys.
- `register` (`"product"` or `"brand"`) says what the project is. Only
  `"product"` switches on `card-radius-admin`, which holds cards to 8px of
  corner radius; a brand surface chooses its own, and without the setting the
  rule is off.
- `enable` lists the opt-in rules a project switches on, for want of a
  convention every design system shares. `label-punctuation` reports a label
  with a trailing colon or an asterisk for a required field. `badge-every-row`
  keeps badges for the exceptions, and `helper-text-every-field` keeps help for
  the fields that need it. `table-without-controls` asks every long table for
  sorting and filtering. `phone-action-missing` asks the phone screen for every
  desktop action, at the cost of one more load per state. `vague-button`,
  `stock-phrase`, `sparkle-icon`, `rainbow-icons` and `page-width-drift` report
  choices that many products make on purpose. Set
  `"enable": ["searchable-dropdown"]` to require a custom dropdown with search.
  An unknown id is a configuration error.
- `rules.z-index-sprawl` takes `maxLayers` (6) and `ceiling` (1000): the most
  distinct positive `z-index` values a screen may use, and the value from which
  one is reported by itself. A project whose own scale starts in the thousands
  raises `ceiling`.
- `rules.table-without-controls` takes `maxRows` (20): the longest table that
  may do without sorting and filtering.
- `rules.control-row-ragged` takes `tolerance` (2) and `maxGap` (48): how many
  px the heights, centres or tops of controls on one line may differ by, and the
  widest space between two controls still compared as one line.
- `disable` keeps a finding on purpose. `route` and `selector` narrow it,
  element by element: where several elements raise one finding, only the matched
  ones leave it. `message` keeps only findings whose message contains that text:
  one third-party `console-error` ("picture-in-picture is not allowed" from a
  Turnstile iframe) instead of every console error on the route. A
  `slow-request` subject is the request (`POST /api/track`), so `selector`
  matches its URL. `reason` is required.
- `axe.exclude` lists selectors axe leaves out. A sandboxed frame without
  `allow-scripts` (an email client's message body) is always left out, since axe
  cannot run inside it and used to wait on it forever. An audit that outlives
  `axe.timeoutMs` (60 s by default) is reported as `a11y/axe-timeout` and the
  run carries on.
- `initScripts` are files, from the project root, run in every page before the
  app's own scripts: the stub of a desktop shell's IPC bridge (Tauri, Electron)
  for a frontend that renders nothing without it, or a fixed clock.

## Rules

Every finding is an error and fails `check`; there is no warning level. A
finding kept on purpose goes under `disable`.

| Rule                      | Reports                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `a11y/<id>`               | every axe-core violation, contrast included, plus `target-size` (WCAG 2.2 AA), which axe ships switched off, at every impact                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `text-clipped`            | text cut by its own or an ancestor's overflow with no ellipsis, a select whose content box is shorter than one line of its font, or a clipped box lower than one line of the text inside it; text wholly outside its clipper, such as the next slide of a carousel, is left out                                                                                                                                                                                                                                                              |
| `text-hard-cut`           | texts in one column that pile up at one length with no ellipsis: cut upstream                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `row-misaligned`          | repeated rows whose n-th cell starts at a different x                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `control-inset`           | a bordered input less than `minInset` (4px) from the edge of the bar or card it sits in, when that box draws its edge with a border, a distinct fill, or a shadow under a fill                                                                                                                                                                                                                                                                                                                                                               |
| `control-row-ragged`      | boxed fields, selects and buttons side by side on one line of one card whose heights or centres differ by more than `tolerance` (2px), whose textarea starts off their top, or whose fields mix font sizes; controls over `maxGap` (48px) apart, on another wrapped line or in another card are not compared                                                                                                                                                                                                                                 |
| `mixed-toggles`           | 3 or more like rows, each with one kind of on and off control, that use more than one kind: a switch, a checkbox, or a pair of On and Off (or Yes and No) buttons                                                                                                                                                                                                                                                                                                                                                                            |
| `edge-misaligned`         | the header's content and the main content start or end up to `maxOffset` (240px) apart                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `content-width`           | the main column using less than `minRatio` (80%) of its region at `minViewport` (1280px) up, on a page with a table or repeated rows; a reading page or a lone form keeps its measure                                                                                                                                                                                                                                                                                                                                                        |
| `page-width-drift`        | routes that set their content in columns of different widths at the first viewport: the main region, or the first box in it 640px or wider that reaches its `max-width`; pages that fill the window are not compared; opt-in through `"enable": ["page-width-drift"]`                                                                                                                                                                                                                                                                        |
| `ragged-column`           | a block on its column's left edge, alone in its row, ending over 15% short and showing it (border, shadow, fill or wrapped text) either next to a block filling the column or because its width is an explicit `max-width` (`max-w-2xl`, `max-w-md`): a lone capped card, form or paragraph is reported, a centred block, media, a form control or a block sized by its content is not; tables, tab lists and small tiles such as avatars are left out                                                                                       |
| `field-edge-drift`        | a boxed field or select that starts 2 to 12px off the left edge most fields of its card, form or page share                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `narrow-page`             | at 1600px up, the main content spanning under 55% of the screen less any side panel, on a page with a card-like surface or a data layout; a reading page or a lone form keeps its measure, and a data page `content-width` reports is not reported twice                                                                                                                                                                                                                                                                                     |
| `palette`                 | a text, fill or border colour farther than `maxDeltaE` (5) from every palette colour                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `blank-route`             | no element matches the main selector, or the main region paints nothing (content in open shadow roots counts, though no other rule measures it; a closed root cannot be read, and a main region declared inside a shadow root is not found)                                                                                                                                                                                                                                                                                                  |
| `horizontal-overflow`     | the page is wider than its viewport                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `fixed-overflow`          | a fixed or sticky element that cannot scroll and runs past the bottom of the window: its content overflows it, or the box itself is taller than the space below where it is pinned (a sticky side panel as tall as its content); a sticky box as tall as its parent, which never sticks, and a fixed box moved off screen are left alone                                                                                                                                                                                                     |
| `icon-contrast`           | an icon-only button or link whose painted fills and strokes are all under 3:1 against its background, `<body>` and `<html>` fills included (WCAG 1.4.11)                                                                                                                                                                                                                                                                                                                                                                                     |
| `raw-placeholder`         | a bracketed lower-case stand-in such as `[media message]`, or a code identifier (`taxRate`, `vat_rate`, `purchase:7905`) shown as a whole text outside code and fields                                                                                                                                                                                                                                                                                                                                                                       |
| `bare-url`                | a web address shown as plain text outside any link, button, summary or code                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `console-error`           | the page logged a console error or threw while loading (missing translation, duplicate key); a failed request is told apart by its address, without the query values; dates and times in the message do not make it a new finding                                                                                                                                                                                                                                                                                                            |
| `click-failed`            | a configured click, scroll, hover or focus found no target, so the screen behind it was not measured                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `empty-dialog`            | an open dialog or drawer (`dialog[open]`, a dialog role, `aria-modal`) with no link, button or field (by tag or by role, checkboxes included) besides its own close control (known by its accessible name, or a picture-only button in a top corner); reach one with `routes[].click`                                                                                                                                                                                                                                                        |
| `capture-failed`          | a route's page could not be loaded or measured on two attempts (a navigation aborted by a dev-server reload, or a web font still loading after 5s); the run carries on                                                                                                                                                                                                                                                                                                                                                                       |
| `dark-scheme-ignored`     | the dark capture of a screen is byte for byte its light one: the app themes by a class or stored preference, so the dark pass measured nothing new; reported once per run                                                                                                                                                                                                                                                                                                                                                                    |
| `text-scale-ignored`      | a screen at a viewport with `textScale` is byte for byte the one without it: the page sizes its text, or its `html` element, in px, so the reader's font setting does nothing; reported once per run                                                                                                                                                                                                                                                                                                                                         |
| `route-uncovered`         | `baseUrl/sitemap.xml` (or one level of its sitemap index) lists pages under a first path segment (`/artistas/*`) that no configured route renders; one finding per group, none with `--routes` or without a sitemap; when the sitemap lists no address on `baseUrl`, the pages of the host it lists first are matched by path, so a localhost run works; at most ten child sitemaps are read, gzip included, and what was not read is counted on stderr                                                                                      |
| `input-zoom`              | a field the user types into sets text under 16px below 1024px wide, so iOS Safari zooms the page on focus                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `placeholder-fit`         | an empty field whose placeholder is over 20% wider than the box its text is laid in, so the hint is cut mid-word                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `cramped-select-caret`    | a single-line native select (appearance not `none`) whose text is inset over 4px: the browser draws its arrow about 2px inside the right border whatever the padding says, so the caret sits flush where the text keeps clear                                                                                                                                                                                                                                                                                                                |
| `input-icon-misaligned`   | a field's trailing or leading icon (the date picker's own, or an absolute svg, img or button laid over a text field) whose centre is over 2px off the content box's centre, or whose gap to the edge is over 2px off the padding on the opposite side                                                                                                                                                                                                                                                                                        |
| `searchable-dropdown`     | a native single-select dropdown regardless of appearance, or an expanded custom listbox picker without an editable search field in the trigger or controlled popup                                                                                                                                                                                                                                                                                                                                                                           |
| `duplicate-nav-icon`      | two navigation entries drawing the same icon (svg markup compared without classes or sizes); a button with `aria-expanded`, a folding section heading, is left out                                                                                                                                                                                                                                                                                                                                                                           |
| `mixed-icon-family`       | one repeated group outside navigation whose single icons mix filled and outline glyphs; one drawing in both states, as in a star rating, is not a mix                                                                                                                                                                                                                                                                                                                                                                                        |
| `rainbow-icons`           | a list of 4 or more like rows whose icons, or the filled tiles behind them, use 4 or more hues at least 30 degrees apart; opt-in through `"enable": ["rainbow-icons"]`                                                                                                                                                                                                                                                                                                                                                                       |
| `sparkle-icon`            | an svg whose class, data attributes or sprite reference name a sparkle or a magic wand, or text with ✨, ✦ or ✧, outside user content; opt-in through `"enable": ["sparkle-icon"]`                                                                                                                                                                                                                                                                                                                                                           |
| `ghost-elevation`         | a bordered box in the page flow with a shadow blurred over 3px (past `shadow-sm`): two edges for one surface; dialogs, popovers and other floating layers are left alone                                                                                                                                                                                                                                                                                                                                                                     |
| `transition-all`          | `transition-property: all` with a duration, which animates layout changes too; one finding per kind of element                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `undersized-text`         | text under 11px in a link, button, label, cell, list item or navigation, or under 12px elsewhere; superscripts, subscripts and code are exempt                                                                                                                                                                                                                                                                                                                                                                                               |
| `tight-leading`           | text wrapped onto two or more lines with a line height under 1.3 times its size; display type of 24px and up is exempt                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `letter-spacing`          | tracking tighter than -0.04em, negative on text under 20px, or over 0.05em on lower-case text longer than 20 characters                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `numeric-alignment`       | a column of repeated rows where 80% of the cells (3 characters and up) are numbers or amounts, left-aligned, or set in proportional digits without `tabular-nums`                                                                                                                                                                                                                                                                                                                                                                            |
| `mixed-column-format`     | a column of 3 or more like rows that writes its dates in more than one format (ISO, slashes, dots, dashes, month first, day first; English and Spanish month names) or its currency both before and after the amount                                                                                                                                                                                                                                                                                                                         |
| `broken-image`            | an image that loaded no pixels or has no source (a lazy loader's `data-src` aside), a video that failed, or a CSS background image whose request failed or answered 400 and up                                                                                                                                                                                                                                                                                                                                                               |
| `unstable-media-size`     | an image or video in the flow with no width and height attributes, no aspect-ratio and no CSS height, so the content below it jumps when it loads; and, once per screen, a cumulative layout shift over 0.1 between navigation and settling, observed from before the page's own scripts                                                                                                                                                                                                                                                     |
| `content-hidden-at-rest`  | 25% or more of the main region's text laid out at opacity 0 or `visibility: hidden` once the page settles; closed `details`, `hidden`, `inert` and `aria-hidden` content is left out                                                                                                                                                                                                                                                                                                                                                         |
| `nested-cards`            | a card (rounded, padded 8px or more, drawing a full border, a shadow or a distinct fill) inside another within three levels; reported once per outer card; controls, badges under 32px, icon tiles and avatars up to 96px, dialogs and popovers are not cards                                                                                                                                                                                                                                                                                |
| `type-scale-sprawl`       | the main region's text in more than 6 font sizes, or two sizes 1px or less apart side by side under one parent; articles, `.prose`/markdown/rich-text bodies, editors, code, superscripts and subscripts are left out                                                                                                                                                                                                                                                                                                                        |
| `accent-overuse`          | more than one button filled with the accent (within deltaE 5) in one main region, form or dialog; the accent is `palette.accent`, else the most saturated filled button, or on a screen of greys the fill with the highest contrast against what is behind it (10:1 and up); a row of two or more buttons (an action bar) keeps one of its own                                                                                                                                                                                               |
| `text-occlusion`          | text whose first line is painted over, at its centre, by an opaque element that is not its ancestor or descendant and covers over 20% of its box; an open dialog and its backdrop are left alone; on-screen texts only, at most 400 sampled                                                                                                                                                                                                                                                                                                  |
| `see-through-layer`       | page text that shows through a pinned bar or layer behind the layer's own text, because its fill is translucent and nothing blurs what is behind it                                                                                                                                                                                                                                                                                                                                                                                          |
| `focus-invisible`         | an element that the Tab pass (the first 30 focusable elements) focuses without any visible change: no outline, box-shadow, border, background or text colour change on it, an ancestor within three levels or an adjacent sibling, once running transitions end                                                                                                                                                                                                                                                                              |
| `touch-target`            | on a screen 480px wide or less, a link, button, tab, checkbox or other widget whose hit area (box, label, absolute `::before`/`::after`) is under 44x44px, or that partly overlaps another; links inside a sentence are exempt                                                                                                                                                                                                                                                                                                               |
| `radius-sprawl`           | more than 4 distinct corner radii among the main region's boxes, pills and circles aside; one finding per screen                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `card-radius-admin`       | a card with a corner radius over 8px; only with `"register": "product"` in the config                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `off-scale-spacing`       | padding, vertical margin or gap in the main region that is not a multiple of 2px, when at least 3 distinct such values appear; 1px and 2px hairlines, a 3px value next to a border, fractions (em maths), a default button's padding and authored content are left out; one finding per screen                                                                                                                                                                                                                                               |
| `icon-text-gap`           | a control whose leading icon sits more than 16px from its label, so the two no longer read as one                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `heading-rhythm`          | a heading in the main region with no more space above it than below it, reported when at least 2 headings do so; a heading first or last in its parent, or beside another block, is not judged; a one-line label (kicker) right above a heading counts as part of it                                                                                                                                                                                                                                                                         |
| `group-gap-ratio`         | a form or fieldset whose median space between one field and the next label is under twice the median space between a label and its own field (labels stacked above their fields only)                                                                                                                                                                                                                                                                                                                                                        |
| `text-cramped`            | text closer than 8px (6px in a box under 24px tall) to a left or right edge that a border or a distinct fill draws; fields, table parts and overflowing text are left out, and so are one to three characters centred in a circle; glyph extents are measured                                                                                                                                                                                                                                                                                |
| `gray-on-color`           | mid-grey text (OKLCH chroma under 0.02, lightness 0.35 to 0.75) on a coloured background (chroma over 0.06); text on a gradient or an image and disabled controls are not judged                                                                                                                                                                                                                                                                                                                                                             |
| `line-length`             | a paragraph, list item or description whose lines run wider than 80ch, on two lines or more; not in tables or code                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `clickable-non-semantic`  | an element showing `cursor: pointer` that is not, and does not sit in or wrap, a link, button, label, summary, field or ARIA widget; the topmost box of a pointer area is reported                                                                                                                                                                                                                                                                                                                                                           |
| `reduced-motion-ignored`  | an animation still running while the screen is captured with `prefers-reduced-motion: reduce` that moves something (transform, translate, rotate, scale) or loops an opacity change for over a second; read from `document.getAnimations()`                                                                                                                                                                                                                                                                                                  |
| `layout-animation`        | a transition on width, height, top, left, a margin or a padding with a duration, or a control transitioning for over 300ms; `transition: all` is `transition-all`'s                                                                                                                                                                                                                                                                                                                                                                          |
| `ascii-ellipsis`          | visible text containing `word...` or ending in `...` outside `code`, `pre`, `kbd`, `samp` and `var`; use `…`                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `label-punctuation`       | a `label` or `legend` ending in a colon or marking the field with an asterisk; opt-in through `"enable": ["label-punctuation"]`                                                                                                                                                                                                                                                                                                                                                                                                              |
| `emoji-icon`              | a heading, button or navigation link that starts with an emoji, or a list whose every row starts with one; flags, reaction counts and user content are left out                                                                                                                                                                                                                                                                                                                                                                              |
| `ornament-character`      | a heading, button or navigation link that starts with an ornament such as ¶, ✦, ❖ or ◆                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `vague-button`            | a button that only says "Submit", "OK", "Yes", "Confirm" or the like, in English or Spanish, on a screen with other buttons; a "Yes" outside a dialog answers a question on the page and is accepted; opt-in through `"enable": ["vague-button"]`                                                                                                                                                                                                                                                                                            |
| `stock-phrase`            | text outside code and user content with a promise that fits any product ("seamless", "supercharge", "cutting-edge", "unlock the power"), in English or Spanish; opt-in through `"enable": ["stock-phrase"]`                                                                                                                                                                                                                                                                                                                                  |
| `helper-text-every-field` | a form of 3 or more fields with the label above, where every field has a text between label and field or right under the field; announced errors are left out; opt-in through `"enable": ["helper-text-every-field"]`                                                                                                                                                                                                                                                                                                                        |
| `placeholder-as-label`    | an input or textarea with a placeholder and no visible label (no label with painted text, no `aria-labelledby` target with text) and no text within 48px above it or to its left; search boxes are left alone, as is a field whose placeholder or `aria-label` opens with search, filter, buscar or filtrar                                                                                                                                                                                                                                  |
| `time-without-datetime`   | a text that is wholly a relative time (`5 min ago`, `hace 3 horas`) or a date, in a cell or list item, with no `<time datetime>` around it and no `title`                                                                                                                                                                                                                                                                                                                                                                                    |
| `crowded-meta-line`       | a text cut by horizontal ellipsis or an active vertical line clamp to fewer than 12 estimated visible characters in a flex row of three or more items on one line (date, chip, name, amount); give it a line of its own                                                                                                                                                                                                                                                                                                                      |
| `value-truncated`         | a date, amount, percentage or document number cut by a horizontal ellipsis or a line clamp, in the element itself or in a child of the box that cuts it; a `title` does not excuse it, and cut names are left alone                                                                                                                                                                                                                                                                                                                          |
| `starved-column`          | a table or grid of 3 or more aligned rows that cuts a column with an ellipsis while another column leaves 16px more than the missing width unused in every row, header, `tfoot` and odd rows included (a table with a partial `colspan` is left out); both columns and the pixels are named                                                                                                                                                                                                                                                  |
| `date-locale`             | on a page whose `<html lang>` is not English or another year-first language (`sv`, `lt`, `ja`, `zh`, `ko`), a text that is wholly an ISO date (`2026-09-30`) or a meta line it leads before a separator (`2026-09-30 · CUOTA`); a title that merely starts with a date is the user's data, and code and fields are left out                                                                                                                                                                                                                  |
| `money-without-unit`      | three or more like rows each showing a two-decimal amount with no currency or percent in it or beside it (`4,20`, `1.505,69`), in a list where no header cell and no heading or caption outside the rows, the title of the card around it included, names a unit; a table with column headers is read by them                                                                                                                                                                                                                                |
| `list-dangling-rule`      | the last item of a list of two or more like items drawing a bottom border (or the divided list drawing one) with nothing after it before its card, panel or region closes; table rows and lists that scroll are left out, and a footer or total after the list passes                                                                                                                                                                                                                                                                        |
| `monospace-prose`         | words in a monospace face (`Casilla 29`, `Sin dato`: a lower-case word, and two words or mostly letters) on a page whose body is not monospace; codes, ids, figures, file names and paths, code elements and authored content keep it                                                                                                                                                                                                                                                                                                        |
| `unbreakable-overflow`    | a run of 16 or more characters with no break opportunity whose glyphs run past the edge of the frame around it (a clipping or scrolling ancestor, or a drawn or filled panel), including a panel that scrolls sideways because of it; code, tables, tab strips, toolbars and one-row strips of links that scroll on purpose are left out                                                                                                                                                                                                     |
| `redundant-total`         | a row labelled Total, Suma or Subtotal whose amount repeats the single item of the list right above it; a subtotal that more amounts and a total follow is left alone                                                                                                                                                                                                                                                                                                                                                                        |
| `label-wrap`              | in label/value pairs, a label of up to four words wraps despite spare value width (text, controls, media and painted boxes count as used), or its sibling SVG viewport is more than 2px off the first text line; ambiguous compositions and missing legacy geometry are left out; optical artwork alignment is not measured                                                                                                                                                                                                                  |
| `untranslated-text`       | on a page whose `<html lang>` is not English, a text that is wholly an English UI word from a small dictionary (`rate`, `amount`, `none`, `null`, `calculation`…), unless the same spelling is native in the page's language; code and fields are left out                                                                                                                                                                                                                                                                                   |
| `id-first-column`         | a table or grid of more than 5 rows whose first column is a UUID or a token of 20 characters or more in at least 80% of the rows; lower-case words joined by `-` or `_` are a name; order and invoice numbers are not judged                                                                                                                                                                                                                                                                                                                 |
| `sticky-table-header`     | a `table` taller than 1.5 viewport heights where some header cell (or the row, section or table around it) is not `position: sticky`, or sticks inside an `overflow` box that does not scroll vertically                                                                                                                                                                                                                                                                                                                                     |
| `row-height-scale`        | body rows of one table that differ in height by more than 2px, or a one-line header row more than 8px taller than the body rows; compact headers may be shorter; rows with a cell that shows two lines or more, in its own text or in what it holds, and rows with an unusual cell count are left out                                                                                                                                                                                                                                        |
| `redundant-column`        | a column of a table of 4 or more rows that shows the same text on every row when that text is also shown by a breadcrumb or a combobox picker outside the table rows                                                                                                                                                                                                                                                                                                                                                                         |
| `repeated-row-action`     | 4 or more rows of one table or grid (`tr` or `role=row`) each holding a button with the same text label (a symbol such as × or ⋯ is an icon, not a label); an icon with a tooltip says it once; a combobox shows a value, not an action; cards and list items keep theirs                                                                                                                                                                                                                                                                    |
| `row-link-only`           | 4 or more like rows of a list or table, up to 96px tall, whose only target is a link that just says "View", "Open", "Details", "Ver" or the like and covers under half the row; a link stretched over the row, a row with a pointer cursor and a link that names an action are left out                                                                                                                                                                                                                                                      |
| `row-hover-missing`       | the first list of 4 or more like rows, up to 96px tall, that open as a whole when clicked, where nothing changes in the row under the pointer; run once per route                                                                                                                                                                                                                                                                                                                                                                            |
| `badge-every-row`         | 4 or more like rows of a list or table that each carry a badge (a short word in a small rounded box with a fill or a border); opt-in through `"enable": ["badge-every-row"]`                                                                                                                                                                                                                                                                                                                                                                 |
| `clipped-popover`         | an absolutely positioned `role=menu`, `listbox` or `tooltip` that reaches past a box with `overflow: hidden` or `clip` that is its containing block (the nearest positioned ancestor) or stands above it; a box between the two does not clip it                                                                                                                                                                                                                                                                                             |
| `z-index-sprawl`          | more than `maxLayers` (6) distinct positive `z-index` values on a screen, or a value from `ceiling` (1000) up; one finding per screen and one per kind of element past the ceiling                                                                                                                                                                                                                                                                                                                                                           |
| `dark-scheme-incomplete`  | in the dark capture of a page whose canvas turns dark: no `color-scheme: dark` on the root or in a `meta[name=color-scheme]`, a native input, select or textarea still painting a light fill, or no `meta[name=theme-color]` that applies to the dark scheme                                                                                                                                                                                                                                                                                 |
| `page-scroll-thread`      | a `role=log` or `aria-live` region of over 20 children that does not scroll, with no scrolling ancestor, on a document taller than 3 viewport heights                                                                                                                                                                                                                                                                                                                                                                                        |
| `nested-modal`            | two or more modal dialogs open at once (declared modal, or each with a backdrop over the page), after the route's clicks; an alert dialog may sit over another                                                                                                                                                                                                                                                                                                                                                                               |
| `gradient-text`           | text painted through `background-clip: text` over a gradient                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `glow-shadow`             | an outer box or text shadow with no offset, a blur of 8px or more and a coloured shadow, or any coloured blur on a dark surface                                                                                                                                                                                                                                                                                                                                                                                                              |
| `side-stripe-accent`      | a padded, rounded, shadowed or filled box with a single left or right border of 3px or more in a colour its other sides do not share, or with a single inset shadow of 3 to 8px on the x axis alone (no blur, spread or y offset), or with an empty filled child of 3 to 8px along that edge; 2px row highlights, rings and two-sided shadows stay clean, and a stripe drawn with `::before` is not seen; quotations, authored content, and an element with `aria-selected="true"` or `aria-current` (or a direct child of one) are left out |
| `eyebrow-label`           | text of 13px or less in capitals or spaced out (0.08em), under 40 characters, directly above an `h1` to `h3` at least 1.5 times its size                                                                                                                                                                                                                                                                                                                                                                                                     |
| `pulsing-decoration`      | an element under 16x16px with an endless animation of opacity or scale, read with motion not reduced                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `purple-gradient`         | a surface over a fifth of the viewport, or a button or padded rounded box, painted with a gradient that has a saturated purple stop (OKLCH hue 270 to 310, chroma over 0.1); off when `palette` itself holds a purple                                                                                                                                                                                                                                                                                                                        |
| `slow-request`            | a document, fetch or server action over `maxMs` (1000ms) while the page loaded; a GET is timed again and must still be over it; a request of the same site that still has no response when the screen is measured counts too (not an event stream, another site, or a path that already answered during that load; the first request of a long poll has no earlier answer, so it is reported); a finding is known by the method, path and query keys, not the query values (`action`, `op` and the like excepted), which are printed as `*`  |
| `sort-broken`             | a sortable header that, clicked twice, leaves its column out of order or never reverses it; slash dates are read day first unless a value of the column only reads month first, and a column that could be either and would be ordered differently is not judged                                                                                                                                                                                                                                                                             |
| `filter-broken`           | the main search, given a word shown in a row, drops that row, keeps every row, or does not restore on clear                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `empty-state-missing`     | a search nothing matches empties the table and shows nothing in its place                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `pagination-broken`       | an enabled "next page" leaves the same rows or cards, repeats over half of them, or "previous page" does not bring them back; beside a table, a "Next" counts as its pager only with a sign of one: a link to another page of the same address, a button named "next page", a pagination container, a numbered "2", text such as "Page 1 of 3", or a disabled "Previous"                                                                                                                                                                     |
| `pagination-missing`      | the main table renders over 300 body rows, or its largest repeated list or card grid over 150 items, with no pager and no virtual scrolling                                                                                                                                                                                                                                                                                                                                                                                                  |
| `action-silent`           | the first form of the main region, submitted while every write fails, changes nothing the user can see                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `interaction-shift`       | a toggle group (`role=group` of `aria-pressed` buttons) whose sticky or surface bar changes height by over 4px as each option is pressed, moving everything below it; every option is put back as it was after                                                                                                                                                                                                                                                                                                                               |
| `modal-dismiss`           | a modal dialog or drawer (declared modal, or with a backdrop over the page) left open by the route's clicks that stays open after a click on its backdrop (the widest band of overlay outside the panel, when one covers the window) or after Escape; it is reopened with the route's clicks between the two tries and after them; alert dialogs are not judged                                                                                                                                                                              |
| `tab-strip-overflow`      | a tab list or navigation strip that scrolls sideways and leaves a tab or link out of sight, naming them; a strip that wraps or moves the rest into a menu is clean                                                                                                                                                                                                                                                                                                                                                                           |
| `premature-empty-state`   | with the data requests held back, a screen or dialog that says it has nothing (English or Spanish) or paints nothing, and then fills once they answer; a skeleton, a spinner or a truly empty list is clean                                                                                                                                                                                                                                                                                                                                  |
| `repeated-text`           | the same text of two words or more in two neighbouring elements of a record: two cells of a table row, or a name and a description under it that looks different; repeated figures, buttons and separate list items are left out                                                                                                                                                                                                                                                                                                             |
| `table-without-controls`  | a table of the main region with more than `maxRows` (20) rows and no pressable header, or no search or filter field or button outside its rows; tables inside a form or dialog are left out; opt-in through `"enable": ["table-without-controls"]`                                                                                                                                                                                                                                                                                           |
| `phone-action-missing`    | a button, link or checkbox a route shows at 1024px or wider, in any of its states, and offers nowhere on a phone viewport, menus opened; opt-in through `"enable": ["phone-action-missing"]`, and it needs both a desktop and a phone viewport; a deliberate case goes under `disable`                                                                                                                                                                                                                                                       |

For `searchable-dropdown`, Codeality measures the rendered route state. Use
`routes[].click` to expand a custom picker and render its controlled listbox for
the audit. The rule checks for an editable search field in that capture.
Filtering behavior requires an interaction test.

For `label-wrap`, icon alignment compares the SVG viewport centre with the first
own-text Range fragment centre. It applies only to an unambiguous sibling
icon/text pair whose SVG width and height are each at most 1.5 times the text
line height. Larger illustrations, stacked compositions and missing legacy
measurements are left out of the icon check; SVG artwork inside the viewport is
not optically measured.

The behaviour rules come from using the screen once per route, after it is
measured. On the first table of the main region: the search box is found by
type, role or a "search"/"buscar" placeholder; a header sorts when it holds a
button or declares `aria-sort`; the pager is a button or link named
"Next"/"Siguiente" (or `›`, `»`) and "Previous"/"Anterior", or a link with
`rel="next"`/`rel="prev"`. Sorting and paging may persist in the app, as they
would for a person.

### Explicit numeric sort keys

A cell can opt in to a numeric primary sort key by marking exactly one rendered
descendant. Set both `data-codeality-sort-type="number"` and
`data-codeality-sort-value` on that primary value:

```html
<td>
  <span data-codeality-sort-type="number" data-codeality-sort-value="2"
    >2 years</span
  >
  <span style="display: block">2025 · 2023</span>
</td>
```

Derive the value from the actual sorting accessor: if the column sorts by
`row.years.length`, emit `String(row.years.length)`. Equal counts remain ties
regardless of the secondary years. The attribute is a trusted declaration of the
visible primary value; Codeality cannot prove that an arbitrary declaration
matches the application's sorting semantics.

Values must be finite plain decimals, with an optional minus sign and dot
fraction. Grouping, surrounding whitespace, exponent notation, leading plus
signs, non-finite values and unsupported types are rejected. Numeric zero is
valid. Missing, invalid, hidden, unsupported-visibility or duplicate
declarations retain the existing leading-`time[datetime]`/full-text fallback;
even a hidden second declaration makes the cell ambiguous. Unmarked cells,
including wrapped currency and USD amounts, keep their existing parsing.

The marker must be a descendant, not the `td` itself. It needs a layout box and
CSS visibility/opacity; this does not establish viewport exposure or absence of
occlusion. Mark only a primary value that the person can read.

A main region with no table is paged through its largest repeated collection:
the visible siblings of one tag that each hold a heading or a worded link, such
as the cards of a grid, outside navigation. Each item is known by its first
link's address, else its heading. The pager is found as above, or by a link
named "2"; following it may load another document. A "next" link whose address
leaves the route (the next article, `/blog/b` from `/blog/a`, rather than
`?page=2` or `/blog/page/2`) is not taken for a pager unless a link named "2"
sits beside it. `pagination-broken` fires when the next page shows only items
the first page showed (whether or not its address changed), when over half of
its items were already on the first page, the mark of an unstable order under
`LIMIT`/`OFFSET`, or when "previous page" does not bring back the first page's
items. The route's address is restored afterwards.

`action-silent` answers every request other than GET, HEAD and OPTIONS with HTTP
500 before it leaves the browser, so the form's own write never reaches the
server, then submits the form. Writes from a service worker or from a window the
form opens are answered the same way, and the block stays until the page is
left, so a late write is caught too. GET requests, WebSocket messages and the
other interactions of a capture are not blocked, so point captures with side
effects at a disposable environment rather than production. Any new text, a new
`role="alert"` or `aria-invalid` field, a dialog or a change of address counts
as telling the user; a form the browser refuses for its own validation passes.
Console errors and requests from that step are not recorded, since the failure
is injected.

Findings are fingerprinted on rule, route, element and, for colour rules only,
colour scheme; viewports and pixel values are left out, so a defect seen at
three widths is one finding. `dark-scheme-ignored` and `text-scale-ignored`
belong to the whole run, so their fingerprint leaves the route out.

## Commands

```text
codeality-ui [--project <dir>] init
codeality-ui [--project <dir>] check [--json] [--routes <glob>]
codeality-ui [--project <dir>] baseline create|update|check [--check-stale]
```

`check --json` prints `{ findings, schemaVersion, diagnostics }`. `findings` is
this tool's own shape; `diagnostics` is the shape shared by the codeality gates:
`tool`, `rule`, `severity`, `location` (`route` here; `path` and `line` in
file-based gates), `message`, `fingerprint`, optional `observed`, `threshold`
and `fix`, and `rerun`, the command that checks that finding again.

With `.codeality-ui-baseline.json` present, `check` fails only on findings the
baseline does not carry, or carries at a better value. Two rules are measured:
`horizontal-overflow` (excess width in px, tolerance 1) and the `a11y/*` axe
rules (affected elements, exact). `baseline create|update` records each value
per screen under `measurements`, and a carried finding that rises past its
tolerance on any screen is reported as new, `worse than recorded`, with one
`worse at <screen>: <recorded> -> <now>` line per screen that rose. A screen the
record does not name, such as a viewport added later, is compared with 0, except
an opened disclosure, which is compared with the value of the same viewport and
scheme with it closed: its button's selector can carry a generated id. The
comparison is always against the recorded value, so it cannot creep. A baseline
written without measurements is compared by count until it is updated; an older
`codeality-ui` rewriting the file drops them. Exit codes: 0 passed, 1 findings,
2 invalid usage or configuration, 3 browser failure. A single page that fails
twice is a `capture-failed` finding, not an exit 3, except under
`baseline create|update`: those exit 3 and leave the file alone, since a
baseline needs every screen. The same holds for an `a11y/axe-timeout`. A
`capture-failed` or `a11y/axe-timeout` finding is always new, whatever the
baseline carries; `disable` or `axe.exclude` accepts a timeout on purpose.

`--routes <glob>` measures only the configured route whose path is exactly that
text, or else those whose path matches (`/admin/**`, which includes `/admin`, or
`'!/admin/**'` for everything else; quote the `!` for the shell), and says on
stderr how many of the configured routes it selected. A full run with `auth`
stops before the browser starts when the credentials or the session file are
missing; a selected run does not, so the public pages can be checked on a
machine without them, and a selected route that bounces to the login page still
fails there. A glob that selects nothing is an exit 2. With a baseline, the
counts line of a selected run leaves out `resolved`: the findings of the routes
it did not measure are not fixed.
