package scaffold

import "strings"

// insertJob returns workflow with job added at the end of its "jobs:"
// block, as deep as the jobs that are there. It works on the text, so every
// other line keeps its bytes and its comments.
func insertJob(workflow, job string) string {
	if keys := jobKeys(workflow); len(keys) > 0 {
		job = reindent(job, keys[0].Column-1)
	}

	// Git on Windows checks a workflow out with CRLF: end the added lines, and a
	// last line that has no end, the same way.
	if strings.Contains(workflow, "\r") {
		job = strings.ReplaceAll(job, "\n", "\r\n")

		if !strings.HasSuffix(workflow, "\n") {
			workflow = strings.TrimSuffix(workflow, "\r") + "\r\n"
		}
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
