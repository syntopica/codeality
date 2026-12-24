package scaffold

import (
	"os"
	"testing"
)

// The Go template shows what init writes, so it holds the same file.
func TestModuleConfigIsTheOneOfTheTemplate(t *testing.T) {
	t.Parallel()

	const templates = "../../../../templates"
	if _, err := os.Stat(templates); err != nil {
		t.Skip("the template is only there in a checkout of the repository")
	}

	template, err := os.ReadFile(templates + "/go-module/codeality-go.yaml")
	if err != nil {
		t.Fatal(err)
	}

	if string(template) != moduleConfig {
		t.Error("templates/go-module/codeality-go.yaml differs from the shipped assets/codeality-go.yaml")
	}
}
