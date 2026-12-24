package scaffold

// workflowJob returns the job id of the workflow text, decoded, and
// whether the workflow has it.
func workflowJob(text, id string) (any, bool) {
	jobs, _ := workflowJobs(text)
	job, found := jobs[id]

	return job, found
}
