#!/usr/bin/env bash
# Proves each lint set is wired: neither may name a lint the installed SDK does
# not know or has removed, the pure fixture must report a codeality strict rule,
# and the Flutter fixture must also report a Flutter-only rule.
set -euo pipefail
cd "$(dirname "$0")/.."

# The analyzer says little about a rule it reaches through an include: a warning
# of another name for an unknown one, nothing for a removed one. So each set is
# analyzed as the options file of a package of its own. That package requires
# the installed SDK, because a rule removed after the lowest SDK a package
# allows is not reported, and it is resolved, or its constraint is not read.
expect_known_rules() {
  local set=$1 stale='undefined_lint|removed_lint|replaced_lint'
  local package output sdk status=0
  sdk=$(dart --version 2>&1 | sed -nE 's/^Dart SDK version: ([^ ]+).*/\1/p')
  package=$(mktemp -d)
  mkdir "$package/lib"
  cp "lib/$set" "$package/analysis_options.yaml"
  printf 'const int one = 1;\n' >"$package/lib/one.dart"
  printf 'name: known_rules\npublish_to: none\nenvironment:\n  sdk: ^%s\n' \
    "$sdk" >"$package/pubspec.yaml"
  (cd "$package" && dart pub get >/dev/null)
  output=$(cd "$package" && dart analyze --format=machine . 2>&1) || status=$?
  rm -rf "$package"
  if grep -qiE "$stale" <<<"$output"; then
    echo "$set: the lint set names a rule this SDK does not know:" >&2
    grep -iE "$stale" <<<"$output" >&2
    exit 1
  fi
  # The SDK also prints notices of its own, such as the one for running as root.
  # Only a diagnostic, or a failure without one, says that the check is void.
  local found other
  found=$(grep -E '^(ERROR|WARNING|INFO)\|' <<<"$output" || true)
  # A deprecated rule still fires, and an SDK release must not break the build.
  grep -i '|deprecated_lint|' <<<"$found" >&2 || true
  other=$(grep -vi '|deprecated_lint|' <<<"$found" || true)
  if [ -n "$other" ] || { [ "$status" -ne 0 ] && [ -z "$found" ]; }; then
    echo "$set: the lint set could not be checked:" >&2
    echo "$output" >&2
    exit 1
  fi
  echo "$set: every rule is known"
}

expect() {
  local fixture=$1 tool=$2
  shift 2
  (cd "test_fixtures/$fixture" && $tool pub get >/dev/null)
  local output
  output=$(cd "test_fixtures/$fixture" && dart analyze --format=machine . 2>&1 || true)
  for rule in "$@"; do
    if ! grep -qi "|$rule|" <<<"$output"; then
      echo "$fixture: expected $rule, got:" >&2
      echo "$output" >&2
      exit 1
    fi
  done
  echo "$fixture: ok ($*)"
}

expect_known_rules analysis_options.yaml
expect_known_rules flutter.yaml
expect pure dart prefer_final_locals
expect flutter_only flutter prefer_final_locals use_key_in_widget_constructors
