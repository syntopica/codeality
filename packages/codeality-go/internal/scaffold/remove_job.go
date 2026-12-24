package scaffold

import "strings"

// removeJob returns workflow without the job id: the lines from its key to
// the next job, less the blank lines and the comments that lead into that.
func removeJob(workflow, id string) string {
	lines := strings.Split(workflow, "\n")
	end := jobsBlockEnd(lines)
	start := -1

	for _, key := range jobKeys(workflow) {
		switch {
		case key.Value == id:
			start = key.Line - 1
		case start >= 0 && key.Line <= end:
			end = key.Line - 1
		}
	}

	if start < 0 || end <= start {
		return workflow
	}

	for end > start+1 && isGap(lines[end-1], indent(lines[start])) {
		end--
	}

	return strings.Join(append(lines[:start:start], lines[end:]...), "\n")
}

// isGap reports a line that separates two jobs: a blank one, or a comment
// no deeper than the job keys.
func isGap(line string, depth int) bool {
	text := strings.TrimSpace(line)

	return text == "" || (strings.HasPrefix(text, "#") && indent(line) <= depth)
}
