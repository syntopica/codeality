#!/bin/sh
# Print the commit that the running processes of an application were started
# from, for `codeality ship --live`. Linux only: it reads /proc.
#
#   running-commit.sh <app directory> <command text> [commit file]
#
#   ssh host 'sh -s -- /srv/shop server.js' < running-commit.sh
#
# <app directory> holds the releases, each in its own directory with a file
# (REVISION by default) that contains its commit. <command text> is a literal
# part of the command line of the processes to check. Run it as their user or
# as root; for a container, inside it.
#
# A `current` link says what the next process will run. A process keeps the
# directory it started in, so this fails while an old one is still alive.
set -u

if [ "$#" -lt 2 ] || [ -z "$1" ] || [ -z "$2" ]; then
  echo "usage: running-commit.sh <app directory> <command text> [commit file]" >&2
  exit 2
fi
app=$(cd -P -- "$1" && pwd -P) || exit 2
text=$2
file=${3:-REVISION}
proc=${RUNNING_COMMIT_PROC:-/proc}

commit=
failed=0
fail() {
  echo "running-commit: $1" >&2
  failed=1
}

for dir in "$proc"/[0-9]*; do
  pid=${dir##*/}
  # This script and the shell that started it carry the same text.
  if [ "$pid" = "$$" ] || [ "$pid" = "$PPID" ]; then continue; fi
  command=$(tr '\0' ' ' 2>/dev/null <"$dir/cmdline") || continue
  case $command in
    *"$text"*) ;;
    *) continue ;;
  esac
  if ! cwd=$(readlink "$dir/cwd"); then
    # It ended while this ran, or it belongs to another user.
    if [ -e "$dir/cmdline" ]; then
      fail "process $pid: cannot read its directory; run this as its user"
    fi
    continue
  fi
  case $cwd in
    "$app" | "$app"/*) ;;
    *) continue ;;
  esac
  case $cwd in
    *' (deleted)')
      fail "process $pid runs from a removed release: $cwd"
      continue
      ;;
  esac
  release=$cwd
  while [ ! -f "$release/$file" ] && [ "$release" != "$app" ]; do
    release=${release%/*}
  done
  found=$(head -n 1 "$release/$file" 2>/dev/null | tr -d '[:space:]')
  case $found in
    '' | *[!0-9a-f]*)
      fail "process $pid: no commit in $file from $cwd up to $app"
      continue
      ;;
  esac
  if [ -n "$commit" ] && [ "$commit" != "$found" ]; then
    fail "process $pid runs $found, another one runs $commit"
  fi
  commit=$found
done

if [ -z "$commit" ] && [ "$failed" = 0 ]; then
  fail "no process with '$text' runs from $app"
fi
if [ "$failed" = 1 ]; then exit 1; fi
echo "$commit"
