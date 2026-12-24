/** A package manager the workflow can be written for. Yarn 1 and later Yarn take different install flags. */
export type WorkflowManager = 'pnpm' | 'npm' | 'yarn' | 'yarn-berry' | 'bun'
