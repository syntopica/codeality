package scaffold

import "strings"

// insertJob returns workflow with job added at the end of its "jobs:"
// block, as deep as the jobs that are there. It works on the text, so every
// other line keeps its bytes and its comments.
func insertJob(workflow, job string) string {
	if keys := jobKeys(workflow); len(keys) > 0 {
		job = reindent(job, keys[0].Column-1)
	}

	lines := strings.Split(strings.TrimSuffix(workflow, "\n"), "\n")

	end := jobsBlockEnd(lines)
	for end > 0 && end < len(lines) && strings.TrimSpace(lines[end-1]) == "" {
		end--
	}

	before := strings.Join(lines[:end], "\n")
	after := strings.Join(lines[end:], "\n")

	if after != "" {
		after += "\n"
	}

	return before + "\n" + job + after
}

// reindent moves job from the depth it is written at to depth.
func reindent(job string, depth int) string {
	var moved strings.Builder

	written := indent(job)

	for line := range strings.Lines(job) {
		if strings.TrimSpace(line) != "" {
			line = strings.Repeat(" ", depth) + line[written:]
		}

		moved.WriteString(line)
	}

	return moved.String()
}
