// Test helper: a finding as `subject level[:status]`, sorted.
export const briefFindings = (findings) =>
  findings
    .map(
      ({ subject, level, status }) =>
        `${subject} ${level}${status ? `:${status}` : ''}`,
    )
    .sort()
