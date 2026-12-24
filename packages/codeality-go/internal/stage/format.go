package stage

import (
	"context"
	"os"
	"slices"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

const formatName = "format"

// Format checks that every file is formatted as gofumpt and gci leave it.
func Format() Stage {
	return Stage{Name: formatName, Run: runFormat}
}

func runFormat(ctx context.Context, env *Env) Result {
	run := env.Run(ctx, env.Dir, "golangci-lint", "fmt", "--diff")

	// It exits 1 when it prints a diff. No diff and a failure is a tool that did
	// not run, and one that crashed may have left files out of its diff.
	items := diffItems(string(run.Stdout))
	if run.Unfinished() || run.ExitCode > 1 || (run.ExitCode != 0 && len(items) == 0) {
		return failedToRun(formatName, &run)
	}

	// Unlike golangci-lint run, fmt walks into nested modules, which have
	// their own configuration and their own gate.
	module := os.DirFS(env.Dir)
	items = slices.DeleteFunc(items, func(item Item) bool {
		return isLeftOut(env.Config, item.Path) || source.InNestedModule(module, item.Path)
	})

	result := Result{Name: formatName, Command: run.Command, Status: StatusPassed, Items: items}
	if len(items) > 0 {
		result.Status = StatusFindings
		result.Detail = "run golangci-lint fmt"
	}

	return result
}

// diffItems returns one item per file of a unified diff.
func diffItems(diff string) []Item {
	var items []Item

	for line := range strings.Lines(diff) {
		name, isHeader := strings.CutPrefix(strings.TrimSpace(line), "+++ ")
		if !isHeader {
			continue
		}

		name = strings.TrimPrefix(name, "b/")
		items = append(items, Item{Code: formatName, Message: "file is not formatted", Path: name, Line: 1, Column: 1})
	}

	return items
}
