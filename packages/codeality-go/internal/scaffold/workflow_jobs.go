package scaffold

import (
	"fmt"

	"go.yaml.in/yaml/v3"
)

// workflowJobs returns the jobs of the workflow text, decoded, by id.
func workflowJobs(text string) (map[string]any, error) {
	var workflow struct {
		Jobs map[string]any `yaml:"jobs"`
	}

	if err := yaml.Unmarshal([]byte(text), &workflow); err != nil {
		return nil, fmt.Errorf("read the workflow: %w", err)
	}

	return workflow.Jobs, nil
}
