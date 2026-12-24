// A Storybook story file: the story format wants the default export, every
// story and the `type Story = StoryObj<typeof meta>` alias in the one file.
export function isStoryFilename(filename: string): boolean {
  return /\.stories\.[mc]?[jt]sx?$/.test(filename)
}
