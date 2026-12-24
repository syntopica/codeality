import { projectPath } from '@/utils/project-path.js'

// Whether a file sits, at any depth, under a project folder of this name.
export function isInFolder(
  filename: string,
  cwd: string,
  folder: string,
): boolean {
  return projectPath(filename, cwd).split('/').slice(0, -1).includes(folder)
}
