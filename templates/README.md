# Templates

These folders are **validated starters** for Next.js, Vite + React, Vite + Vue,
Nuxt 4, Astro, Tauri, a generic TypeScript package, a Python package, a Dart
package, a Flutter app, a Swift package and a Go module.

## Published dependencies

Inside this repository the templates take the `@syntopica/*` packages and
`eslint-plugin-code-policy` as `workspace:*`. When you **copy a template out**,
replace each of those with the published range, for example `^0.10.2` for
`@syntopica/eslint-config` (`npm view <package> version` prints the current
one). A copy also needs its own `pnpm-workspace.yaml`, with the allowed build
scripts and the overrides its template names: see
[docs/adoption/new-repo.md](../docs/adoption/new-repo.md).

## nextjs-app: failure reports

`src/failureReports` sends one small event to Sentry, or to a service that reads
its envelopes, for each failure of the server, a queue worker or the browser. It
needs no SDK, and sends nothing until `SENTRY_DSN` is set on the server.

- **What leaves:** the error type, a machine code such as `ECONNREFUSED`, stack
  positions, the route template, a fixed operation name and the release. Never
  the message, the request, the query, the user or a real path segment.
- **Server:** `instrumentation.ts` reports what no handler caught. Where a queue
  or a `catch` handles the error, call
  `reportFailure({ surface: 'worker', operation: 'send-invoices', error })` with
  a fixed name.
- **Browser:** `instrumentation-client.ts` sends uncaught errors and rejections
  to `/api/browser-error`, and the server forwards them. The DSN stays on the
  server. The endpoint is public, takes only that exact shape from the same
  origin, and has limits per page, per address and in total. List the fixed
  words of your routes in `routeWords.ts`: any other segment is sent as `*`.
- **`basePath` and `assetPrefix`:** set them in `next.config.ts`; the reports
  read them from there. With an `assetPrefix` on another origin, also set
  `crossOrigin: 'anonymous'` and send CORS headers from that origin, or the
  browser hides the errors of those files.
- **Proxy:** the limit per address reads the last entry of `x-forwarded-for`.
  With two proxies in front that is the inner one, so change it in
  `allowBrowserFailure.ts`.

To leave it out, delete the folder, `app/api/browser-error`,
`instrumentation.ts` and `instrumentation-client.ts`. To use it elsewhere, copy
the folder with its tests. It is a template and not a package because it is
small, and each application decides what is safe to send.

## python-package

`python-package` is the odd one out: it is a **uv** project, not a pnpm one, and
its quality chain is `codeality-py gate` rather than `pnpm check:ci`. It depends
on `syntopica-codeality-py` from PyPI and ships a committed `uv.lock`.

```bash
uv sync
uv run codeality-py gate
```

## dart-package and flutter-app

Like `python-package`, these are outside the pnpm workspace: Dart projects whose
quality chain is `codeality-dart gate`. Inside this repository they take
`codeality_lints` by `path:`; when you copy one out, replace that with
`codeality_lints: ^0.1.0` and activate the CLI:

```bash
dart pub global activate codeality_dart
dart pub get            # flutter pub get for flutter-app
codeality-dart gate
```

`flutter-app` carries no platform folders; add the ones you need with
`flutter create --empty --platforms ios,android .`. It adds the platform
folders, `.metadata` and a `README.md`, and leaves the existing files alone.
Without `--empty` it also writes `test/widget_test.dart` for a counter app the
template does not have.

## swift-package

A SwiftPM library whose quality chain is `codeality-swift gate`. Its
`codeality-swift.yaml`, `.swift-format` and `.swiftlint.yml` are what
`codeality-swift init` writes.

```bash
swift test
codeality-swift gate
```

## go-module

A Go module whose quality chain is `codeality-go gate`. Its `codeality-go.yaml`
and `.golangci.yml` are what `codeality-go init` writes.

```sh
go test ./...
codeality-go gate
```
