package scaffold

import (
	"os"
	"strings"
)

// planLintConfig plans .golangci.yml. Init owns the file down to the
// "local overrides" marker and never touches what follows it.
//
// Beside a configuration under another name the file would never be read, so
// that is a conflict not even --force can write away: what the other file
// holds is the module's own, and only a person can merge it.
func planLintConfig(root *os.Root, name string) PlannedFile {
	if other, found := shadowingLintConfig(root, name); found {
		return PlannedFile{
			Path: name, Disposition: Conflict,
			Detail: "golangci-lint reads " + other + " instead; move what it adds below the local overrides line and delete it",
		}
	}

	existing, found := readText(root, name)
	if !found {
		return created(name, lintConfig)
	}

	head, overrides, marked := strings.Cut(existing, overridesMarker)
	if marked && head+overridesMarker == lintConfig {
		return PlannedFile{Path: name, Disposition: Unchanged, Detail: "current"}
	}

	if !marked {
		return PlannedFile{
			Path: name, Disposition: Conflict, Content: lintConfig,
			Detail: "differs and has no local overrides block; use --force to replace it",
		}
	}

	return PlannedFile{
		Path: name, Disposition: Conflict, Content: lintConfig + overrides,
		Detail: "differs; use --force to replace it (local overrides are kept)",
	}
}
