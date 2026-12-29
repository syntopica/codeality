/** The lefthook.yml entry that runs `PRE_PUSH_SECRET_SCRIPT_PATH`. */
export const PRE_PUSH_SECRET_HOOK = `pre-push:
  scripts:
    secrets.sh:
      runner: sh
`
