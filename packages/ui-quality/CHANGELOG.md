# Changelog

## Unreleased

### Action required

- `slow-request` reports a long poll that has not answered when the screen is
  measured, the first request of each load included: it cannot be told from a
  hung request. Keep each one with a `disable` entry, for example
  `{ "rule": "slow-request", "selector": "/api/poll", "reason": "long poll" }`.
- Dates and times in a `console-error` message, and query values in a
  `slow-request` address, no longer count towards the fingerprint, so an
  accepted finding stays accepted on the next run. Only the name of an operation
  (`action`, `method`, `op`, `operation`, `operationName`) is kept: two requests
  to one path that differ in another value are now one finding. If your baseline
  accepts one with a date or a query, run `codeality-ui baseline update`.
- A `console-error` for a failed request now names its address, with the query
  keys and `<id>` for an opaque id, so one accepted 404 no longer hides the
  next. It has a new fingerprint: if your baseline accepts one, run
  `codeality-ui baseline update`. A `disable` entry that matches the whole
  message needs the address too.
- `slow-request` prints `*` for every query value but the name of an operation.
  Write `*` in a `disable` entry that names such a request.
- A key `codeality-ui.json` does not know is now a configuration error (exit 2)
  that names it, in every section. It used to be ignored: a mistyped `selector`
  in a `disable` entry turned the rule off on every element. Correct or remove
  the key.
- Playwright 1.57 or later is required. Earlier versions do not let the writes
  of a service worker be blocked.
- Under a hash router (`auth.loginPath: "/#/login"`), the hash route counts too:
  a route `/` that lands on `#/dashboard` passed before and now needs
  `"redirectsTo": "/#/dashboard"`.
- A route that ends on another path is now a `capture-failed` finding that names
  both addresses. A private route sent to a sign-in page used to be measured,
  and passed, under its own name. Set the new `routes[].redirectsTo` (a path or
  a glob) on a route that redirects on purpose, or list the page it leads to.
- A known finding that spreads to a screen the baseline has no value for is now
  new: an overflow accepted at 390px hid one of 1720px at 1280px. After adding a
  viewport or a colour scheme, run `codeality-ui baseline update`.
- `baseline create` and `baseline update` exit 3 and write nothing when a screen
  could not be loaded, and a `capture-failed` finding is never known. A baseline
  recorded with the server down made every later check pass. Run
  `codeality-ui baseline update` if yours carries one.
- An empty `viewports` list is now a configuration error. It used to measure
  nothing and pass. Remove the key to get the default sizes.
- `dark-scheme-ignored`, `text-scale-ignored` and a `route-uncovered` group with
  an accent or a space have a new fingerprint. If your baseline accepts one, run
  `codeality-ui baseline update`.
- `route-uncovered` now works when `baseUrl` is not the address the sitemap
  lists, as on localhost: pages are matched by path. A run that passed silently
  may report uncovered routes.
- A baseline that carries an `a11y/axe-timeout` no longer hides it. Fix the
  timeout with `axe.exclude` or `axe.timeoutMs`, or accept it with a `disable`
  entry, then run `codeality-ui baseline update`.

### Changes

- Fix: the sort and search pass finds a table search field named only by its
  `aria-label`.

- Fix: the saved session leaves out an IndexedDB database that holds a value a
  state file cannot carry, such as a `CryptoKey` or a `Blob`, instead of
  restoring an empty object in its place. A sign-in kept there is made again.
  When the browser cannot export IndexedDB at all, the session is saved with its
  cookies and `localStorage`, where saving it failed.
- Fix: `side-stripe-accent` leaves the stripe of a selected or current item
  (`aria-selected="true"`, `aria-current`) alone.
- Fix: `stress: true` no longer stalls on a cell holding a long run of spaces.
- Fix: the `localStorage` of a route whose capture failed is restored before the
  next route is loaded, also when the page was still redirecting, had ended on
  another origin or was hung, on a site opened from files, and when the page
  redirected at once. A route that hangs while it loads no longer stops the
  routes after it.
- A page that stops responding after it loaded no longer hangs the run. When it
  answers nothing for `axe.timeoutMs` plus 5 s (65 s by default) it is tried
  again, then reported as `capture-failed`, and the next route is captured.
- `phone-action-missing` no longer puts record data in a finding: links and
  checkboxes that differ from one row or card to the next are left out, as are
  buttons labelled with their record's text, and an address or phone number in a
  name is replaced. If your baseline accepts such a finding, run
  `codeality-ui baseline update`.
- `phone-action-missing` waits for a menu that fills after it opens, opens the
  sections of a drawer before closing it, opens a row menu named like a header
  one, and no longer counts the actions of the page a menu button navigates to.
- `phone-action-missing` no longer names an unlabelled checkbox "on"; only a
  button or submit input is named after its value.
- `phone-action-missing` now reports a desktop action such as "Delete account"
  when the phone only has the "Delete" the desktop offers as well.
- `repeated-text` no longer reports two table columns that happen to agree, such
  as two people or two plans. Neighbouring cells are reported when they are
  styled differently, or when the two columns agree on every row over at least
  three mostly different values.
- An animated gradient stop, or an animated shape in a clip path or pattern, no
  longer fails the capture of its whole route.
- `premature-empty-state` no longer reports a loader that sits outside an empty
  or not yet mounted main region, and it now judges a hash route, which it did
  not load again.
- The pass that opens menus for `phone-action-missing` no longer lets a delayed
  write of a button reach the server, or leaves a window it opened.
- Fix: `row-height-scale` no longer reports a header row that is taller only
  because a column name wraps, as on a phone.
- Fix: `sticky-table-header` reports a header that scrolls away: only some cells
  sticky, or sticky inside an `overflow` wrapper that does not scroll
  vertically, `<body>` included when `<html>` sets `overflow` too. New findings
  may appear.
- Fix: version numbers such as `1.0.2` and names such as "Market 12" are no
  longer read as dates. Month names must be written whole or cut to three
  letters.
- Fix: `redundant-total` leaves a subtotal alone when more amounts and a total
  follow it.
- Fix: `repeated-row-action` no longer asks for an icon where the button shows
  only a symbol, such as × or ⋯.
- Fix: `money-without-unit` reads the unit from the title of the card around the
  list, also when header and body are separate boxes.
- Fix: `id-first-column` accepts long readable names such as
  `billing-notification-service`.
- New `routes[].samples` and `headline-figure-blank`: a headline figure that is
  zero, a dash or empty on most sample records of a route is reported once.
- New `codeality-ui pdf <file|url>...` command for generated documents:
  overlapping text, text off the page or inside the margin, left edges off their
  column and fonts that are not embedded. It adds the `unpdf` dependency.
- New opt-in `action-feedback-place` and `action-feedback-vanishes`: the failure
  messages of a run's first forms are compared, so a screen that reports
  somewhere else, or drops the message within ten seconds, is named.
- New `siblings` setting and rule `sibling-drift`: routes that show the same
  kind of screen are compared by toolbar, checkbox column, header height, tab
  style and primary button place.
- New opt-in rule `selection-partial`: a selection action that sends only some
  of the ticked rows without saying which or how many it left out. It presses
  the buttons of the selection with every HTTP write answered in the browser and
  WebSocket messages dropped; a GET that changes something still reaches the
  server, so enable it only against a disposable environment.
- New opt-in rule `phone-action-missing`: an action of the desktop screen that
  no state or menu of the phone screen offers.
- New opt-in rule `table-without-controls`: a table of more than
  `rules.table-without-controls.maxRows` (20) rows with no sortable header, or
  no search or filter.
- New rule `repeated-text`: a row or card that shows the same words twice, such
  as a name printed again as the description. New findings may appear.
- New rule `premature-empty-state`: each route is loaded once more with its data
  requests held back, and an empty message or a blank panel that content later
  replaces is reported. New findings may appear.
- New rule `tab-strip-overflow`: a tab list or navigation strip that scrolls
  sideways and hides some of its items. New findings may appear.
- `side-stripe-accent` also sees a stripe of 3px or more drawn with an inset box
  shadow, such as a row highlight on `:focus-within`. New findings may appear.
- `stress: true` measures every screen again with long names, extreme amounts
  and empty values written into its rows, and names the value that broke the
  layout.
- A list with row checkboxes is measured again with one row and with three rows
  ticked. New findings may appear, and a run takes two more captures of each
  such screen. Writes are held off the server from the first tick until the page
  is left, so a debounced autosave does not get through. What the page sends
  over a WebSocket meanwhile is dropped too, from dedicated workers as well; a
  socket of a shared worker is not held. A list that mirrors its selection into
  the query string is measured ticked as well. A ticked screen the baseline does
  not name is compared with the value recorded for the screen at rest.
- New rule `starved-column`: a table cuts one column while another has spare
  width that would have shown the text, `tfoot` and odd rows included. A table
  with a partial `colspan` is left out. New findings may appear.
- Fix: a cut date, amount or document number is reported by `value-truncated`
  only, not by `starved-column` or `text-clipped` as well.
- New rule `value-truncated`: a date, amount, percentage or document number cut
  with an ellipsis or a line clamp. New findings may appear.
- A baseline that is not valid JSON, such as one with merge conflict markers, is
  a configuration error (exit 2) that names the file, raised before the browser
  starts. It used to exit 3 after every screen was captured.
- `blank-route` no longer fails on a main region that web components draw in
  open shadow roots.
- `sort-broken` reads a column of MM/DD/YYYY dates month first when one of its
  values only reads that way, and leaves unjudged a column that reads both ways
  with different orders.
- `pagination-broken` no longer takes the "Next" of a wizard, or of a docs page,
  beside a table for its pager. A table pager needs a sign of one; a bare
  "Previous"/"Next" pair with no disabled state, numbers or pagination container
  is no longer checked.
- A disclosure button with an `aria-controls` id generated on each load is found
  again by its position, instead of failing with `capture-failed`.
- A web font that never arrives no longer hangs the run: after 5 seconds the
  screen is a `capture-failed` finding that names the font, and the next route
  is measured.
- A disclosure button that removes or hides itself once pressed, such as a
  one-way "Show more", no longer fails the capture when what it controls shows.
- A finding worse than recorded now names each screen that rose, with the
  recorded and the current value.
- `check --routes` no longer counts the accepted findings of the routes it did
  not measure as `resolved`.
- New rule `nested-modal`: two or more modal dialogs open at once after the
  route's clicks. An alert dialog over another is accepted.
- New rule `row-link-only`: 4 or more like rows that open only through a small
  "View" or "Open" link. Stretch the link over the row.
- New opt-in rules `badge-every-row` (a badge on every row of a list) and
  `helper-text-every-field` (help on every field of a form).
- New rules `emoji-icon`, `ornament-character`, `mixed-column-format`,
  `mixed-toggles`, `field-edge-drift` and `row-hover-missing`: emojis and
  ornaments used as icons, dates or amounts written several ways in one column,
  settings switched on by different controls, a field a few pixels off the
  others, and rows that open when clicked but do not react to the pointer. New
  findings may appear.
- New opt-in rules `vague-button`, `stock-phrase`, `sparkle-icon`,
  `rainbow-icons` and `page-width-drift`.
- `accent-overuse` also works on a screen of greys, where the primary button is
  the black one. New findings may appear.
- `purple-gradient` also reports buttons and cards, not only big surfaces. New
  findings may appear.
- `row-misaligned` leaves fields up to 12px apart to `field-edge-drift`, which
  names the field that is off.
- Fix: `check --json` lost everything after the first 64 KB when its output went
  to a pipe.
- `side-stripe-accent` also reports a stripe drawn as an empty child element
  along the edge, not only as a border. New findings may appear.
- Fix: with two dialogs stacked, `modal-dismiss` reported the top one as still
  open after it closed, because the one under it was.
- Fix: a sign-in the site refuses ends the run at once with exit code 2 and
  names the credential variables. The same credentials were sent again on every
  screen, which can lock an account.
- Fix: a session file that is not a valid Playwright storage state exits 2 and
  names the file, instead of failing as a browser error.
- Fix: `route-uncovered` reads addresses in CDATA, numeric entities and gzip
  sitemaps, matches `/diseño` with its encoded address, and no longer reports a
  page that only shares the first letters of the base path. It says on stderr
  how many child sitemaps it did not read and how many pages are on another
  site.
- Fix: the rerun command of a finding works for a route with glob characters and
  for `route-uncovered`. `--routes` takes an exact configured path before it
  tries the glob.
- Fix: two routes never share a screenshot file. `/カート` and `/ログイン` were
  both saved as the root page.
- Fix: a search or a next page that is still loading when the wait ends is not
  judged by `filter-broken`, `empty-state-missing` and `pagination-broken`.
- Fix: `slow-request` no longer lists requests caused by the searches, sorts and
  page changes of the run itself.
- Fix: `routes[].localStorage` is written for a route whose address has accents
  or spaces.
- Fix: `modal-dismiss` judges only modal dialogs. A cookie banner or a chat
  widget that leaves the page usable is not reported.
- Fix: `numeric-alignment` reads where the digits are, so amounts at the right
  edge of a flex cell or on a right-to-left page are not called left-aligned.
- Fix: `money-without-unit` accepts a currency sign or code beside the amount,
  in another element or in the text of the row.
- Fix: `gray-on-color` leaves out text on its own gradient or image.
- Fix: `untranslated-text` accepts "No" on Catalan and Galician pages.
- Fix: `heading-rhythm` measures from the small label over a heading (kicker).
- Fix: `line-length` measures the lines and not only the box, so an address
  split by `<br>` in a wide paragraph is not reported.
- Fix: `bare-url` leaves out addresses in code, buttons and summaries.
- Fix: `mixed-icon-family` leaves out one icon drawn both filled and outlined,
  as in a star rating.
- Fix: `text-clipped` leaves out text wholly outside the box that clips it, such
  as the next slide of a carousel. A table column past the edge is still
  reported.
- Fix: `control-inset` counts a wrapper as a container only when it draws an
  edge: a border, a distinct fill, or a filled box with a shadow.
- Fix: `nested-cards` and `card-radius-admin` leave out icon tiles and avatars
  up to 96px a side.
- Fix: `text-cramped` accepts one to three characters centred in a circle.
- Fix: `empty-dialog` counts items that are buttons, links or fields by role,
  and checkboxes, as content.
- Fix: `ragged-column` leaves out tab lists, boxes as wide as their content and
  small tiles such as avatars.
- Fix: `edge-misaligned` treats a static or sticky sidebar under a full-width
  header as a rail, and ignores a skip link parked off the page, as do
  `content-width` and `narrow-page`.
- Fix: `unbreakable-overflow` leaves out a one-row strip of links that scrolls
  sideways, without needing the `tablist` role.
- Fix: the sign-in presses a submit button written without a `type`, and an
  `<input type="submit">`. Every capture waited 30 seconds and failed on a form
  that had only one of those.
- Fix: a route that bounces to the sign-in page once more right after a sign-in
  is opened again instead of being measured as that page.
- Fix: signing in no longer fills and submits a form of the app. A signed-in
  page with an email and a password field, such as "new user", received the
  credentials of the run on every capture.
- Fix: `action-silent` keeps every write off the server: one sent late, one from
  a window the form opens, and one from a service worker. Windows it opened are
  closed.
- Fix: a sort header that is disabled or cannot be clicked no longer hides a
  `sort-broken` found on another one.
- Fix: `sort-broken` reads "1,200" as twelve hundred. A correct column of $950,
  $1,200 and $3,000 was reported as out of order. In a column that writes
  decimals with a comma, "1,234" stays a decimal.
- Fix: rows hidden by CSS no longer count when judging search and paging.
- Fix: a toggle group is left as it was, also when several options or none were
  on.
- Fix: the Tab pass goes on past a date or time field, whose parts each take a
  Tab.
- Fix: `slow-request` times a GET again at the address it was sent to, and an
  error answer no longer counts as a fast one.
- Fix: text is measured in its real font when the page sets
  `font-feature-settings`. Line heights, placeholder widths, the height of a
  select's text and tabular digits were read from a 10px default, and a `"tnum"`
  feature now counts as tabular digits.
- Fix: a hidden label no longer stretches the tap area of its field to the
  corner of the page.
- Fix: `clipped-popover` follows the boxes the browser clips by. It missed a
  menu cut by a card around its containing block, and reported one that a box
  between the two does not cut.
- Fix: `fixed-overflow` and `text-occlusion` read a pinned bar against the
  window on a route that has scrolled. A sidebar as tall as the window was
  reported as unreachable, and text passing under a top bar as covered.
- Fix: `row-height-scale` leaves out a row whose cell stacks or wraps text
  inside a child element, such as a name over an email address.
- Fix: `repeated-row-action` judges only buttons in a table or grid row. Cards
  and list items keep the label of their main action.
- Fix: a `disable` entry with a `selector` or `message` applies to every element
  of a grouped finding, not only to the first one. It could hide your own
  element of the same colour, or have no effect, depending on the page order.
- Fix: `--routes '/admin/**'` includes `/admin`, and a leading `!` selects what
  the rest does not match: `'!/admin/**'` is everything outside admin, at any
  depth. The documented `'/!(admin)**'` skipped every nested page without saying
  so. A selected run now says how many of the configured routes it opens.
- `slow-request` also reports a data request of the same site that still has no
  response when the screen is measured. A 9-second endpoint passed, on a screen
  that never showed its data, while a 3-second one failed. New findings may
  appear.
- Fix: apps that route by the URL hash (`/#/orders`,
  `auth.loginPath: "/#/login"`) sign in and are checked for arrival. Only
  pathnames were compared, so the sign-in form was measured as every route.
- Fix: a sign-in form shown in place by an app that keeps its token in
  `sessionStorage` is filled again on each viewport and scheme, and the saved
  state now includes IndexedDB. Only the first screen was signed in; the rest
  measured the sign-in form.
- An `a11y/axe-timeout` is never known debt: `baseline create` and `update` exit
  3 and write nothing, and `check` reports it whatever the baseline carries. A
  baseline recorded on a timeout passed every later run with no accessibility
  audit.
- Fix: a disclosure screen the baseline does not name is compared with the value
  of the same viewport and scheme without it, instead of 0. A button whose
  `aria-controls` is a generated id failed every accepted accessibility and
  overflow finding of its route when the id changed.
- Fix: the `routes[].localStorage` entries of one route are removed before the
  next route opens, and are not saved with the sign-in session. Later routes
  were measured with them, so findings depended on the order of the routes.
- Fix: `redundant-column` and `repeated-row-action` no longer take an editable
  picker inside a table row for the value the page shows, or for a repeated
  action.
- Fix: `placeholder-as-label` leaves alone a search or filter box written as a
  plain text input, told by the first word of its placeholder or `aria-label`.
- Fix: `label-wrap` counts inputs, media and painted boxes as space the value
  takes, so a label beside a full-width field or a progress bar is not reported
  for free space that is not there.
- Fix: `pulsing-decoration` records the size an animated dot is laid out at, not
  the size its scale happens to give it when read.
- Fix: `dark-scheme-incomplete` accepts a `<meta name="color-scheme">` tag in
  place of the CSS `color-scheme`.
- Fix: `icon-contrast` measures the fill and stroke an svg is painted with, not
  its `color`, so a white logo on a dark footer passes and a pale fixed fill
  under a dark `color` is reported.
- Fix: `empty-dialog` knows a close button by its accessible name,
  screen-reader-only text included, and takes a picture-only button in a top
  corner of the dialog for the close cross, whatever language it is named in.
  New findings may appear.
- Fix: `palette` reads a `light-dark()` token as the colour it takes in the
  scheme of the capture. It came out as a grey that is neither value.
- Fix: `duplicate-nav-icon` leaves out buttons with `aria-expanded`, so the
  chevron shared by folding section headings is not reported.

## 0.12.0

- New: `viewports[].textScale` measures a page with the reader's larger default
  text, such as 2 for 200%. Every rule then runs on the enlarged page.
- New: `text-scale-ignored` reports a run whose enlarged screens are identical
  to the normal ones, because the page sizes its text in px.
- New: `icon-text-gap` reports a control whose leading icon sits more than 16px
  from its label.
- New: `see-through-layer` reports page text showing through a pinned bar behind
  the bar's own text, when nothing blurs it.
- `text-clipped` also reports a line cut from above or below: a clipped box
  lower than one line of its text, as when a flex column squeezes a preview. A
  project may see new findings from it after the upgrade.

## 0.11.2

- Fix: `text-clipped` finishes on a long list. It searched every element for
  each cell of each row, so a page with a few thousand truncated cells kept the
  check at full CPU until its timeout.
- Fix: the rules that read what an element holds look it up in an index built
  once per capture instead of walking the whole page for every element.
- Fix: `sort-broken` leaves out a cell that spans several columns. A group or
  summary row at the end of a correctly sorted table was read as a value of its
  first column and reported as out of order.

## 0.11.1

- Fix: an absolute `auth.storageState` is used as it is. It was joined under the
  project root, so a session file that existed was reported as missing. A
  relative path still starts at the project root.

- Fix: the messages about a missing or expired `auth.storageState` print the
  resolved path of the session file instead of the configured value.

## 0.11.0

- The published package now includes `CHANGELOG.md`, so an installed copy
  carries its own release notes. `baseline-changes` (in
  `@syntopica/quality-config`) prints the sections an upgrade passed.

- New: `input-icon-misaligned` reports a field whose trailing or leading icon
  sits more than 2px off the content box's vertical centre, or whose gap to the
  field's edge differs by more than 2px from its padding on the opposite side.
  It covers the picker icon of date, time, datetime-local, month and week inputs
  and a text-free absolute svg, img or button laid over a text field in a
  positioned wrapper. The picker icon is read through DevTools, so it is
  measured in Chromium only.

- Fix: `touch-target` skips controls the page cannot reach: inside `inert`, with
  `pointer-events: none`, or inside `aria-hidden="true"` while a modal is open
  (Radix marks the background so). They no longer count as small or overlapping.

- Fix: `touch-target` no longer reports a page control that overlaps a control
  inside a modal dialog (`aria-modal="true"` or `showModal()`): the dialog makes
  the page inert, so the two never compete for a tap. Two controls inside the
  dialog that cross are still reported.

- Change: `ragged-column` also reports a block whose width is an explicit
  `max-width` left-aligned in a wider column, with no full-width neighbour
  needed and prose included; media, form controls and centred blocks are left
  alone. The probe now records the computed `max-width`.

- New: opt-in `searchable-dropdown` reports native single-select dropdowns and
  expanded custom listbox pickers without an editable search field.

- Fix: the table search probe skips editable comboboxes used to pick options.

## 0.10.0

- New: `redundant-column` reports a table column whose text is identical on
  every row of 4 or more and equals a breadcrumb item or a combobox value on the
  page.

- New: `repeated-row-action` reports 4 or more rows of a table that each hold a
  button with the same text label; an icon with a tooltip would say it once.

- New: `cramped-select-caret` reports a single-line native select whose text is
  inset past 4px: Chromium paints the arrow about 2px inside the right border
  whatever `padding-right` says, so the caret sits flush where the text keeps
  clear. An unpadded select, a list box and `appearance: none` are left alone.

- New: text-clipped reports text cut to an ellipsis while a wider neighbour on
  its row leaves more width unused than the text is missing, in every row of the
  list: a name held to a fixed 112px beside a stretched cell of two words.

- Fix: a route's clicks no longer leave the pointer on what they clicked. The
  row under it painted its hover colours into the screenshot and the
  measurements; a `hover` the route asks for still applies.

- Fix: sort-broken, filter-broken and the table pager no longer read a table
  while the request their own click or search sent is still open. Rows that
  changed meanwhile, a loading placeholder or an optimistic guess, were taken
  for the result. A sort still loading at the deadline is skipped rather than
  judged.

- Fix: placeholder-fit leaves a text area alone when it wraps the whole hint
  into the lines it has room for; a text area too short for its hint is still
  reported.

- Fix: palette resolves custom properties declared on the main region or one of
  its ancestors, such as an app shell, not only on the root.

- Fix: edge-misaligned does not compare the side of the main region that a fixed
  full-height rail occupies; the other side is still compared.

- Fix: mixed-icon-family leaves an svg over 64px on its longest side alone; it
  is a drawing or a chart, not an icon.

- Fix: interaction-shift measures a toggle group inside a panel of records (a
  list, a table, or a section with a heading) by its own row, not by the panel
  that grows with the records.

- Fix: the probe skips an element clipped to nothing (`clip-path: inset(50%)`,
  or an empty `clip: rect()` on an out-of-flow box), so a visually hidden skip
  link is not reported as clipped or covered text.

- Fix: time-without-datetime no longer takes a period filter such as "7 días" or
  "2 hours" for a relative timestamp; "5 min ago" and "3h" still are.

- Fix: nested-cards exempts an inline link or button no taller than 64px that is
  styled as a button; a taller linked card inside a card is still reported.

- Fix: touch-target overlap and text occlusion let content scroll out from under
  a bar fixed to the bottom of the window, as a phone tab bar is, while a fixed
  top bar and pinned content still count.

- Fix: a signed-in page that holds password fields, such as an account page that
  changes the password, is no longer taken for the login form; a login form
  needs a visible username field too.

- Fix: the probe skips the children of an element clipped to one pixel, so a
  visually hidden search wrapper no longer reports its input.

- Fix: interaction-shift measures a toggle group placed straight in the main
  region by its own row, so a filter that changes the length of the list below
  it is not reported.

- Fix: focus-invisible records each element's resting look after dropping focus,
  so a field the page focuses on load is no longer reported.

- Fix: wrapped short labels detect sibling SVG viewports misaligned with the
  first text line, preserving legacy snapshots and leaving ambiguous
  compositions unclassified.

- Fix: crowded metadata detects actively truncated line-clamped labels, while
  fitting text and legacy snapshots retain their prior behavior.

- Fix: table row-height checks allow compact headers while preserving oversized
  header and inconsistent body-row findings.

- Fix: list-end divider inference stops at genuine scrolling ancestors,
  preserving non-scrolling frames and distinct inner cards.

- Fix: column wrapping evidence follows the candidate content edge instead of a
  separately constrained child, preserving painted edges and genuine wrapping.

- Fix: visible-copy and typography checks ignore unpainted transparent PDF
  selection glyphs while retaining opaque, gradient and shadow-painted text.
- Fix: column width checks preserve intrinsic button/tab widths, retaining
  column adjacency and noninteractive content checks.
- Fix: spacing defaults accept 2px token half steps; irregular spacing checks
  and existing exclusions remain active.
- Fix: route opening follows pending client document redirects within its
  settling cap and rejects failed redirects while preserving SPA history
  updates.
- Fix: quantity alignment ignores recognized dates and clock times, preserving
  amount checks and existing alphanumeric-reference behavior.
- Fix: the capture probe excludes Recharts' private measurement span only while
  it is entirely above the viewport; a visible element with that ID is still
  inspected.
- Fix: navigation and form login wait for DOM readiness, then bound resource
  loading and network settling together so an unfinished image cannot stall
  capture.
- Fix: `raw-placeholder` preserves alphanumeric invoice references while
  continuing to detect letter-only snake_case implementation labels.
- Fix: `text-hard-cut` requires at least three eligible texts and ignores
  unspaced reference codes before inferring a truncation limit.

- Fix: `time-without-datetime` no longer treats compact eight-digit references
  with a letter suffix as relative durations. Spaced and explicitly named
  durations remain eligible.

- New rule: `control-row-ragged`, on by default. Fields, selects and buttons
  drawn as boxes side by side on one line of one card are reported when their
  heights or centres differ by more than `tolerance` (2px), a multi-line
  textarea starts off the others' top, or the fields use different font sizes:
  an inline edit row where a helper text makes one cell taller and the field
  centred in the next one drops. `rules.control-row-ragged` takes `tolerance`
  and `maxGap` (48px). It may report on projects that passed before.

- Add a message verdict rubric with fixtures for the unhappy-path audit.

## 0.9.0

### Minor Changes

- feat: `horizontal-overflow` and the `a11y/*` rules carry a numeric measurement
  per screen (`measurements` in `--json` findings, `observed` and `threshold` in
  diagnostics), kept at its worst through grouping and merging. The baseline
  records it, and `check` fails a carried finding that grew past its tolerance
  (1 px, exact element count).
- feat: `check --json` adds `schemaVersion` and `diagnostics`, the shape shared
  by the codeality gates, beside the existing `findings`; each diagnostic
  carries a `rerun` command scoped to its route.

### Patch Changes

- fix: the baseline counts occurrences. Each fingerprint is recorded as often as
  it was reported, but the check compared membership, so a baselined violation
  that started occurring more often passed as known. Every occurrence beyond the
  recorded count is now new, and every fixed occurrence is reported as resolved.

- New rules: `crowded-meta-line`, `date-locale`, `money-without-unit`,
  `list-dangling-rule`, `monospace-prose`, `unbreakable-overflow`,
  `redundant-total`, `label-wrap` and `untranslated-text`, for list and panel
  defects found by eye on a Spanish admin screen. They may report on projects
  that passed before. The probe now also reads `<html lang>`, the body's font
  family and each element's computed `top`.
- New behaviour check: `modal-dismiss`. A dialog the route's clicks leave open
  is clicked on its backdrop and sent Escape, reopened by replaying the clicks
  in between and afterwards; it is reported when either leaves it open.
- `fixed-overflow` now also reports a sticky or fixed box taller than the space
  below where it is pinned, not only one whose content overflows it.
- `raw-placeholder` now also reports a code identifier shown as a label
  (`taxRate`, `vat_rate`, `purchase:7905`).

## 0.8.0

- **Breaking:** the warning severity is gone. Every finding is an `error`,
  `Severity` is `'error'` alone, and `--json` reports `"severity": "error"` on
  every finding. Rules that warned before, the AI-made tells, `moderate` and
  `minor` axe violations, `dark-scheme-ignored` and `route-uncovered` included,
  now say so. `check` already failed on any finding, so its exit code does not
  change; a consumer that filtered findings by severity sees them all. A finding
  kept on purpose goes under `disable`.
- New rule: `ragged-column`, for blocks stacked in one column that stop at
  different right edges, such as a capped heading or note over a full-width
  card. It may report on projects that passed before.
- New behaviour check: `interaction-shift`. On the first screen of each route,
  every toggle group (`role=group` of `aria-pressed` buttons) in the main region
  is pressed through, and a bar around it that changes height by over 4px is
  reported. The option pressed before is pressed again afterwards.
- New rule: `narrow-page`, for a whole page capped to a narrow column on a wide
  screen: at 1600px up, content spanning under 55% of the screen less any side
  panel, on a page with a card-like surface or a data layout. A `max-w-4xl`
  report spans 51% at 1600px and 43% at 1920px; a 1280px container spans 75% and
  63%. Reading pages and lone forms keep their measure, and a data page
  `content-width` already reports is not reported twice.

## 0.7.0

- New rules, all `warn`: `off-scale-spacing` (at least 3 distinct padding,
  vertical margin or gap values in the main region that are not multiples of
  4px), `heading-rhythm` (2 or more headings with no more space above than
  below), `group-gap-ratio` (a form whose field groups are not at least twice as
  far apart as a label is from its field), `text-cramped` (text under 8px, or
  6px in a box under 24px tall, from a left or right edge that a border or a
  fill draws), `gray-on-color` (mid-grey text on a coloured fill, in OKLCH) and
  `line-length` (a wrapped paragraph over 80ch). They may report on projects
  that passed before. The probe now also reads margins, gap, glyph extents, the
  measure in `ch`, cursor, role, transitions, `z-index`, gradients, shadows,
  `color-scheme`, `theme-color`, the document height and the running animations,
  and the capture reads the animations that run with motion not reduced (the
  screens are captured with it reduced).

- New rules, `warn`: `ascii-ellipsis` (`...` instead of `…`),
  `placeholder-as-label` (a field named only by its placeholder),
  `time-without-datetime` (a relative time or date in a cell with no
  `<time datetime>` and no `title`) and the opt-in `label-punctuation` (a
  trailing colon or a required asterisk on a label). New top-level config
  `enable` lists the opt-in rules a project switches on; the only one is
  `label-punctuation`.

- New rules, `warn`: `clickable-non-semantic` (a pointer cursor on something
  that is not a link, button or ARIA widget), `reduced-motion-ignored` (an
  animation that moves, or loops opacity for over a second, still running with
  reduced motion on) and `layout-animation` (a transition on width, height, top,
  left, margin or padding, or a control transitioning for over 300ms).

- New rules, `warn`: `id-first-column` (UUIDs or opaque tokens leading a table
  of more than 5 rows), `sticky-table-header` (a table over 1.5 viewport heights
  whose header does not stick) and `row-height-scale` (body rows more than 2px
  apart, or a header row more than 8px off them).

- New rules, `warn`: `clipped-popover` (a menu, listbox or tooltip cut off by an
  `overflow: hidden` ancestor), `z-index-sprawl` (more than 6 distinct layers,
  or one from 1000 up; options `rules.z-index-sprawl.maxLayers` and `.ceiling`),
  `dark-scheme-incomplete` (a dark page without `color-scheme: dark`, with a
  light native field, or without a dark `theme-color`) and `page-scroll-thread`
  (a long live region that grows the page instead of scrolling in a pane).

- New advisory rules, `warn`: `gradient-text`, `glow-shadow`,
  `side-stripe-accent`, `eyebrow-label`, `pulsing-decoration` and
  `purple-gradient`, the AI-made tells of the design rubric.

- New rules, all `warn`: `off-scale-spacing` (at least 3 distinct padding,
  vertical margin or gap values in the main region that are not multiples of
  4px), `heading-rhythm` (2 or more headings with no more space above than
  below), `group-gap-ratio` (a form whose field groups are not at least twice as
  far apart as a label is from its field), `text-cramped` (text under 8px, or
  6px in a box under 24px tall, from a left or right edge that a border or a
  fill draws), `gray-on-color` (mid-grey text on a coloured fill, in OKLCH) and
  `line-length` (a wrapped paragraph over 80ch). They may report on projects
  that passed before. The probe now also reads margins, gap, glyph extents, the
  measure in `ch`, cursor, role, transitions, `z-index`, gradients, shadows,
  `color-scheme`, `theme-color`, the document height and the running animations,
  and the capture reads the animations that run with motion not reduced (the
  screens are captured with it reduced).

- New rules, `warn`: `ascii-ellipsis` (`...` instead of `…`),
  `placeholder-as-label` (a field named only by its placeholder),
  `time-without-datetime` (a relative time or date in a cell with no
  `<time datetime>` and no `title`) and the opt-in `label-punctuation` (a
  trailing colon or a required asterisk on a label). New top-level config
  `enable` lists the opt-in rules a project switches on; the only one is
  `label-punctuation`.

- New rules, `warn`: `clickable-non-semantic` (a pointer cursor on something
  that is not a link, button or ARIA widget), `reduced-motion-ignored` (an
  animation that moves, or loops opacity for over a second, still running with
  reduced motion on) and `layout-animation` (a transition on width, height, top,
  left, margin or padding, or a control transitioning for over 300ms).

- New rules, `warn`: `id-first-column` (UUIDs or opaque tokens leading a table
  of more than 5 rows), `sticky-table-header` (a table over 1.5 viewport heights
  whose header does not stick) and `row-height-scale` (body rows more than 2px
  apart, or a header row more than 8px off them).

- New rules, `warn`: `clipped-popover` (a menu, listbox or tooltip cut off by an
  `overflow: hidden` ancestor), `z-index-sprawl` (more than 6 distinct layers,
  or one from 1000 up; options `rules.z-index-sprawl.maxLayers` and `.ceiling`),
  `dark-scheme-incomplete` (a dark page without `color-scheme: dark`, with a
  light native field, or without a dark `theme-color`) and `page-scroll-thread`
  (a long live region that grows the page instead of scrolling in a pane).

- New rules, all `warn`: `off-scale-spacing` (at least 3 distinct padding,
  vertical margin or gap values in the main region that are not multiples of
  4px), `heading-rhythm` (2 or more headings with no more space above than
  below), `group-gap-ratio` (a form whose field groups are not at least twice as
  far apart as a label is from its field), `text-cramped` (text under 8px, or
  6px in a box under 24px tall, from a left or right edge that a border or a
  fill draws), `gray-on-color` (mid-grey text on a coloured fill, in OKLCH) and
  `line-length` (a wrapped paragraph over 80ch). They may report on projects
  that passed before. The probe now also reads margins, gap, glyph extents, the
  measure in `ch`, cursor, role, transitions, `z-index`, gradients, shadows,
  `color-scheme`, `theme-color`, the document height and the running animations,
  and the capture reads the animations that run with motion not reduced (the
  screens are captured with it reduced).

- New rules, `warn`: `ascii-ellipsis` (`...` instead of `…`),
  `placeholder-as-label` (a field named only by its placeholder),
  `time-without-datetime` (a relative time or date in a cell with no
  `<time datetime>` and no `title`) and the opt-in `label-punctuation` (a
  trailing colon or a required asterisk on a label). New top-level config
  `enable` lists the opt-in rules a project switches on; the only one is
  `label-punctuation`.

- New rules, `warn`: `clickable-non-semantic` (a pointer cursor on something
  that is not a link, button or ARIA widget), `reduced-motion-ignored` (an
  animation that moves, or loops opacity for over a second, still running with
  reduced motion on) and `layout-animation` (a transition on width, height, top,
  left, margin or padding, or a control transitioning for over 300ms).

- New rules, `warn`: `id-first-column` (UUIDs or opaque tokens leading a table
  of more than 5 rows), `sticky-table-header` (a table over 1.5 viewport heights
  whose header does not stick) and `row-height-scale` (body rows more than 2px
  apart, or a header row more than 8px off them).

- New rules, all `warn`: `off-scale-spacing` (at least 3 distinct padding,
  vertical margin or gap values in the main region that are not multiples of
  4px), `heading-rhythm` (2 or more headings with no more space above than
  below), `group-gap-ratio` (a form whose field groups are not at least twice as
  far apart as a label is from its field), `text-cramped` (text under 8px, or
  6px in a box under 24px tall, from a left or right edge that a border or a
  fill draws), `gray-on-color` (mid-grey text on a coloured fill, in OKLCH) and
  `line-length` (a wrapped paragraph over 80ch). They may report on projects
  that passed before. The probe now also reads margins, gap, glyph extents, the
  measure in `ch`, cursor, role, transitions, `z-index`, gradients, shadows,
  `color-scheme`, `theme-color`, the document height and the running animations,
  and the capture reads the animations that run with motion not reduced (the
  screens are captured with it reduced).

- New rules, `warn`: `ascii-ellipsis` (`...` instead of `…`),
  `placeholder-as-label` (a field named only by its placeholder),
  `time-without-datetime` (a relative time or date in a cell with no
  `<time datetime>` and no `title`) and the opt-in `label-punctuation` (a
  trailing colon or a required asterisk on a label). New top-level config
  `enable` lists the opt-in rules a project switches on; the only one is
  `label-punctuation`.

- New rules, `warn`: `clickable-non-semantic` (a pointer cursor on something
  that is not a link, button or ARIA widget), `reduced-motion-ignored` (an
  animation that moves, or loops opacity for over a second, still running with
  reduced motion on) and `layout-animation` (a transition on width, height, top,
  left, margin or padding, or a control transitioning for over 300ms).

- New rules, all `warn`: `off-scale-spacing` (at least 3 distinct padding,
  vertical margin or gap values in the main region that are not multiples of
  4px), `heading-rhythm` (2 or more headings with no more space above than
  below), `group-gap-ratio` (a form whose field groups are not at least twice as
  far apart as a label is from its field), `text-cramped` (text under 8px, or
  6px in a box under 24px tall, from a left or right edge that a border or a
  fill draws), `gray-on-color` (mid-grey text on a coloured fill, in OKLCH) and
  `line-length` (a wrapped paragraph over 80ch). They may report on projects
  that passed before. The probe now also reads margins, gap, glyph extents, the
  measure in `ch`, cursor, role, transitions, `z-index`, gradients, shadows,
  `color-scheme`, `theme-color`, the document height and the running animations,
  and the capture reads the animations that run with motion not reduced (the
  screens are captured with it reduced).

- New rules, `warn`: `ascii-ellipsis` (`...` instead of `…`),
  `placeholder-as-label` (a field named only by its placeholder),
  `time-without-datetime` (a relative time or date in a cell with no
  `<time datetime>` and no `title`) and the opt-in `label-punctuation` (a
  trailing colon or a required asterisk on a label). New top-level config
  `enable` lists the opt-in rules a project switches on; the only one is
  `label-punctuation`.

- New rules, all `warn`: `off-scale-spacing` (at least 3 distinct padding,
  vertical margin or gap values in the main region that are not multiples of
  4px), `heading-rhythm` (2 or more headings with no more space above than
  below), `group-gap-ratio` (a form whose field groups are not at least twice as
  far apart as a label is from its field), `text-cramped` (text under 8px, or
  6px in a box under 24px tall, from a left or right edge that a border or a
  fill draws), `gray-on-color` (mid-grey text on a coloured fill, in OKLCH) and
  `line-length` (a wrapped paragraph over 80ch). They may report on projects
  that passed before. The probe now also reads margins, gap, glyph extents, the
  measure in `ch`, cursor, role, transitions, `z-index`, gradients, shadows,
  `color-scheme`, `theme-color`, the document height and the running animations,
  and the capture reads the animations that run with motion not reduced (the
  screens are captured with it reduced).

## 0.6.0

- New rules, both `warn`: `radius-sprawl` (more than 4 distinct corner radii in
  the main region, pills and circles aside) and `card-radius-admin` (a card with
  a corner radius over 8px), which runs only with the new top-level config
  `"register": "product"` (`"brand"` leaves it off). The probe now resolves a
  percentage `border-radius` against the box's width.

- New rule, `warn`: `touch-target`. On a screen 480px wide or less, a link,
  button or ARIA widget whose hit area (box, label and absolutely positioned
  `::before`/`::after`) is under 44x44px, or that partly overlaps another
  target. Links inside a sentence are exempt. It may report on phone screens of
  projects that passed before. The probe now reads `display` and the tap area.

- New rule, `warn`: `focus-invisible` (keyboard focus that changes nothing
  visible). The capture now presses Tab through the first 30 focusable elements
  after the probe and compares each with its unfocused look; a ring painted on
  an ancestor (`:focus-within`) or a sibling counts.

## 0.5.0

- New rules, all `warn`: `nested-cards` (a card inside a card within three
  levels, once per outer card), `type-scale-sprawl` (over 6 font sizes in the
  main region, or two sizes 1px apart side by side; authored content left out),
  `accent-overuse` (more than one accent-filled button in one main region, form
  or dialog, an action bar keeping one of its own) and `text-occlusion` (text
  painted over by an opaque element, checked with `elementFromPoint` at the
  centre of its first line).
- `palette.accent` names the primary-action colour for `accent-overuse`; without
  it the most saturated filled button is taken.
- `unstable-media-size` also reports a cumulative layout shift over 0.1 while
  the page loads, from a `layout-shift` observer installed before the page's own
  scripts. `broken-image` also reports a CSS background image whose request
  failed or answered 400 and up.
- The probe now reports CSS background image addresses and, for on-screen text,
  the element painted over its first line.

## 0.4.0

- New rules, all `warn`: `undersized-text`, `tight-leading`, `letter-spacing`,
  `numeric-alignment`, `broken-image`, `unstable-media-size` and
  `content-hidden-at-rest`. The probe now reads line height, letter spacing,
  font weight and family, `font-variant-numeric` (and whether the font's digits
  are tabular), text alignment and transform, line count, corner radius and
  padding, plus every visible image and video and the share of the main region's
  text painted invisible.
- `numeric-alignment` may report a table whose amounts are left-aligned or set
  in proportional digits on projects that passed before.
- `routes[].scroll` (`"bottom"` or a selector), `routes[].hover` and
  `routes[].focus` measure a screen after scrolling, hovering or focusing; a
  target that matches nothing is reported as `click-failed`, whose message now
  names the action.
- `ghost-elevation` (warn): a bordered box in the page flow whose shadow blurs
  over 3px, past Tailwind's `shadow-sm`, so shadcn's resting Card and Input
  pass. Dialogs, popovers and anything inside a fixed or absolute layer are left
  alone.

## 0.3.0

- New rules: `empty-dialog` (an open dialog or drawer offering nothing but its
  close control), `placeholder-fit` (a placeholder over 20% wider than its
  field), `pagination-missing` now also covers a repeated list or card grid of
  over 150 items with no pager, `duplicate-nav-icon`, `mixed-icon-family` and
  `transition-all`.
- `dark-scheme-ignored`: the dark capture of a screen is byte for byte its light
  one, so the app themes by a class or stored preference; reported once per run.
- `route-uncovered`: pages listed in `baseUrl/sitemap.xml` (and one level of a
  sitemap index) under a first path segment no configured route renders. Child
  sitemaps are read only from the site under test, without following redirects,
  and a sitemap over 50 MB is ignored.
- axe's `target-size` (WCAG 2.2 AA, 24px) is switched on, so projects upgrading
  will see new `a11y/target-size` findings.
- `text-clipped` reports a select whose content box is shorter than one line of
  its font.
- `check --routes <glob>` measures only the matching configured routes; a
  selected run does not require the auth credentials up front.
- `disable[].message` keeps only the findings whose message contains that text.
- `content-width` applies only to a main region that lays out data (a table, or
  three or more row items); reading pages and lone forms keep their measure.
- A "next" link that leaves the route (the next article) is no longer taken for
  a pager unless a link named "2" sits beside it.
- The table search finds React tables (no whitespace between cells), login skips
  hidden honeypot fields, and a screen that fails twice becomes a
  `capture-failed` finding instead of ending the run.

## 0.2.0

- `viewports[].mobile` emulates a phone (touch, pixel ratio 3, the iPhone Safari
  user agent from Playwright's `iPhone 15` device) at the configured size, so a
  layout chosen from the user agent can be measured from a desktop machine. Such
  a screen is labelled `390x844 phone` in reports and screenshot names.
- `icon-contrast` reads the page colour on `<body>` and `<html>`: a dark theme
  that paints its background there was measured over white (1.52:1 reported,
  5.9:1 on screen), and a gradient there now skips the icon as one on a button
  does.
- axe leaves out sandboxed frames without `allow-scripts`, which it cannot enter
  and used to wait on forever; `axe.exclude` adds selectors, and an audit past
  `axe.timeoutMs` (60 s) is reported as `a11y/axe-timeout` instead of hanging
  the run.
- `initScripts` runs project files in every page before the app's scripts, so a
  Tauri or Electron frontend can be measured with its IPC bridge stubbed.

## 0.1.0

- `codeality-ui check`, `baseline` and `init`: drive each configured route in
  Playwright at every viewport, in light and dark, and report design defects
  with a screenshot per screen and `.codeality-ui/report.json`.
- Rules: every axe violation as `a11y/<id>`, `text-clipped`, `text-hard-cut`,
  `row-misaligned`, `control-inset`, `content-width`, `palette`, `blank-route`,
  `horizontal-overflow`, `edge-misaligned`, `fixed-overflow`, `icon-contrast`,
  `raw-placeholder`, `bare-url`, `console-error` and `input-zoom`.
- `auth.storageState` reuses a session the project mints itself (magic link,
  SSO) instead of filling a password form; a missing file or an expired session
  fails with exit 2.
- `console-error` leaves out what axe-core logs while it fetches stylesheets to
  read the CSSOM: under a narrow `connect-src` that refusal is the tool's, not
  the page's.
- Search and empty-result checks read every table of a list grouped into one
  table per group, and no behaviour check runs while a modal dialog hides the
  main region.
- Sign-in happens on the route that bounces to the login page, not on the first
  route only, so a run that starts on a public page still measures the private
  ones; missing credentials fail before the browser starts.
- `edge-misaligned` and `content-width` measure what a sideways-scrolling frame
  shows, not the full width of the wide table inside it.
- `row-misaligned` accepts a right-aligned column whose cells end at one x.
- `text-hard-cut` ignores texts that end a sentence, one label repeated on every
  row, and texts from one template that differ only in digits.
- `pagination-broken` also pages a main region with no table through its
  repeated collection (a card grid, a list), following pager links that load
  another document, and reports a next page that repeats the first page's items
  or over half of them. Pager links are also found by `rel="next"`/`rel="prev"`.
- Elements the browser does not render (inside a closed `<details>`, under
  `content-visibility: hidden`) are no longer measured.
- A page that never lets its network go idle is measured 5 seconds after the
  load event instead of failing the run on a timeout.
