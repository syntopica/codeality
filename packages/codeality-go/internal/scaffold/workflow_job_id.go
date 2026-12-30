package scaffold

import (
	"fmt"
	"maps"
	"slices"
	"strings"
)

// workflowJobID returns the id of the job init owns in the workflow text for
// the module in workingDirectory. Paths that differ only in punctuation, such
// as "apps/a-b" and "apps/a/b", ask for one id: the module that comes second
// gets "-2", so it does not replace the job of the first.
func workflowJobID(text, workingDirectory string) string {
	base := jobID(workingDirectory)

	// planWorkflow refuses a workflow that cannot be read.
	jobs, err := workflowJobs(text)
	if err != nil {
		return base
	}

	for _, id := range slices.Sorted(maps.Keys(jobs)) {
		if isNumberedJobID(id, base) && jobDirectory(jobs[id]) == workingDirectory {
			return id
		}
	}

	id := base

	// Taken only by a job whose own path asks for this id: any other job under
	// it is an edited one, which is a conflict.
	for number := 2; ; number++ {
		owner := jobDirectory(jobs[id])
		if owner == "" || !isNumberedJobID(id, jobID(owner)) {
			return id
		}

		id = fmt.Sprintf("%s-%d", base, number)
	}
}

// isNumberedJobID reports whether id is base, or base with a number after it.
func isNumberedJobID(id, base string) bool {
	if id == base {
		return true
	}

	number, found := strings.CutPrefix(id, base+"-")

	return found && number != "" && strings.Trim(number, "0123456789") == ""
}

// jobDirectory returns the directory the run steps of a decoded job start in,
// or "" when it names none.
func jobDirectory(job any) string {
	for _, key := range []string{"defaults", "run"} {
		fields, _ := job.(map[string]any)
		job = fields[key]
	}

	fields, _ := job.(map[string]any)
	directory, _ := fields["working-directory"].(string)

	return directory
}
