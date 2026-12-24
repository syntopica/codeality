package stage

import (
	"bytes"
	"context"
	"strings"
)

// Mod checks that go.mod and go.sum are what the code needs, no more and
// no less, and that the downloaded modules are the ones they name.
func Mod() Stage {
	return Stage{Name: "mod", Run: runMod}
}

func runMod(ctx context.Context, env *Env) Result {
	const name = "mod"

	tidy := env.Run(ctx, env.Dir, "go", "mod", "tidy", "-diff")
	if tidy.Unfinished() {
		return failedToRun(name, &tidy)
	}

	result := Result{Name: name, Command: tidy.Command + " && go mod verify", Status: StatusPassed}

	if tidy.ExitCode != 0 {
		if len(bytes.TrimSpace(tidy.Stdout)) == 0 {
			return failedToRun(name, &tidy)
		}

		result.Items = append(result.Items, moduleItem("mod-tidy", "go.mod or go.sum is not tidy; run go mod tidy"))
	}

	verify := env.Run(ctx, env.Dir, "go", "mod", "verify")
	if verify.Unfinished() || verify.ExitCode != 0 {
		modified := modifiedModules(&verify)
		if verify.Unfinished() || len(modified) == 0 {
			failed := failedToRun(name, &verify)
			failed.Items = result.Items

			return failed
		}

		result.Items = append(result.Items, modified...)
	}

	if len(result.Items) > 0 {
		result.Status = StatusFindings
	}

	return result
}

// modifiedModules returns an item for every module that "go mod verify" says
// differs from the one go.sum names. Its other errors, such as a cache it cannot
// read, say nothing about a module.
func modifiedModules(verify *ToolRun) []Item {
	var items []Item

	for line := range strings.Lines(string(verify.Stderr)) {
		if strings.Contains(line, " has been modified") {
			items = append(items, moduleItem("mod-verify", strings.TrimSpace(line)))
		}
	}

	return items
}
