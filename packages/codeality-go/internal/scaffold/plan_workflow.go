package scaffold

import (
	"maps"
	"os"
	"reflect"
)

// planWorkflow plans the module's job in the repository's codeality.yml,
// leaving every other job byte-identical.
func planWorkflow(root *os.Root, workingDirectory string) PlannedFile {
	text, found := readText(root, workflowName)
	id := workflowJobID(text, workingDirectory)
	job := renderJob(id, workingDirectory)

	if !found {
		return created(workflowName, workflowHeader+job)
	}

	planned := PlannedFile{Path: workflowName, Disposition: Merge, Detail: "add job " + id, Content: insertJob(text, job)}
	expected, _ := workflowJob("jobs:\n"+job, id)

	if existing, hasJob := workflowJob(text, id); hasJob {
		if reflect.DeepEqual(existing, expected) {
			return PlannedFile{Path: workflowName, Disposition: Unchanged, Detail: "job " + id + " current"}
		}

		planned.Disposition = Conflict
		planned.Content = insertJob(removeJob(text, id), job)
		planned.Detail = "job " + id + " was edited; use --force to replace it"
	}

	if !changesOnly(text, planned.Content, id, expected) {
		return PlannedFile{
			Path: workflowName, Disposition: Conflict,
			Detail: "job " + id + " cannot be written into this file safely; check that it is valid, with a jobs: block, or write the job by hand",
		}
	}

	return planned
}

// changesOnly reports whether after is the workflow before with the job id
// set to expected and every other job as it was. The edit works on lines,
// and a workflow laid out in a way it did not foresee must not be broken.
func changesOnly(before, after, id string, expected any) bool {
	want, err := workflowJobs(before)
	if err != nil {
		return false
	}

	want = maps.Clone(want)
	if want == nil {
		want = make(map[string]any)
	}

	want[id] = expected
	got, err := workflowJobs(after)

	return err == nil && reflect.DeepEqual(got, want)
}
