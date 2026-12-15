/** A file of a project as a repository-relative path with `/` separators. */
export function inProject(project, file) {
  return project === '.' ? file : `${project}/${file}`
}
