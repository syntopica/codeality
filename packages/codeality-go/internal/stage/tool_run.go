package stage

// ToolRun is what running an external tool produced.
type ToolRun struct {
	// Command is the command line, for the report.
	Command string
	// ExitCode is -1 when a signal ended the tool.
	ExitCode int
	Stdout   []byte
	Stderr   []byte
	// Missing reports that the tool could not be started at all.
	Missing bool
}

// Unfinished reports that the tool did not come to an end of its own, so
// whatever it printed is not its answer.
func (r *ToolRun) Unfinished() bool {
	return r.Missing || r.ExitCode < 0
}
