#!/bin/sh
# A lefthook script, not a command: lefthook skips every command on a push that
# only deletes, renames or moves files.
exec gitleaks git --no-banner --redact --log-opts="HEAD --branches --tags --not --remotes=origin"
