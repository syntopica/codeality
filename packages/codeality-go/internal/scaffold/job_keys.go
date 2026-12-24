package scaffold

import "go.yaml.in/yaml/v3"

// jobKeys returns the key nodes of the jobs of the workflow text, in order.
// The parser finds them, so a quoted key, a trailing comment or a key of the
// same name inside another job is told apart.
func jobKeys(text string) []*yaml.Node {
	var workflow struct {
		Jobs yaml.Node `yaml:"jobs"`
	}

	if err := yaml.Unmarshal([]byte(text), &workflow); err != nil || workflow.Jobs.Kind != yaml.MappingNode {
		return nil
	}

	var keys []*yaml.Node

	for index := 0; index < len(workflow.Jobs.Content); index += 2 {
		keys = append(keys, workflow.Jobs.Content[index])
	}

	return keys
}
