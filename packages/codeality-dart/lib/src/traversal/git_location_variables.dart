/// The variables that tie git to one repository. Git exports them to the hooks
/// it runs; there they would make `git ls-files` read a root as if it were the
/// top of that repository.
const Set<String> gitLocationVariables = {
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_PREFIX',
};
