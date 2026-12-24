package stage

import (
	"context"
	"fmt"
	"path/filepath"
	"slices"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/baseline"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

const duplicatesName = "duplicates"

// Duplicates runs jscpd over the module.
func Duplicates() Stage {
	return Stage{Name: duplicatesName, Run: runDuplicates}
}

func runDuplicates(ctx context.Context, env *Env) Result {
	files, err := duplicateSources(env)
	if err != nil {
		return Result{Name: duplicatesName, Status: StatusFailedToRun, Detail: err.Error()}
	}

	// Without a path jscpd falls back to the whole directory.
	if len(files) == 0 {
		return Result{Name: duplicatesName, Status: StatusPassed, Detail: "no files to compare"}
	}

	paths := make([]string, len(files))
	for index, file := range files {
		paths[index] = file.Path
	}

	run, report, err := runJscpd(ctx, env, paths)
	if err != nil {
		return Result{Name: duplicatesName, Command: run.Command, Status: StatusFailedToRun, Detail: err.Error()}
	}

	if report == nil {
		return failedToRun(duplicatesName, &run)
	}

	// Its exit code is 0 as well when it compared nothing.
	if report.Statistics.Total.Sources == 0 && slices.ContainsFunc(files, func(file *source.File) bool {
		return holdsClone(file, env.Config.Duplicates.MinTokens)
	}) {
		return Result{
			Name: duplicatesName, Command: run.Command, Status: StatusFailedToRun,
			Detail: fmt.Sprintf("jscpd compared none of the %d files of the module", len(files)),
		}
	}

	return duplicatesResult(env, &run, report)
}

// duplicatesResult turns a jscpd report into the result of the stage.
// With a recorded section the stage fails on new clones; without one, on
// the duplicated share passing the threshold.
func duplicatesResult(env *Env, run *ToolRun, report *jscpdReport) Result {
	result := Result{Name: duplicatesName, Command: run.Command}
	percentage := report.Statistics.Total.Percentage
	result.Detail = fmt.Sprintf("%.2f%% duplicated (threshold %.2f%%)", percentage, env.Config.Duplicates.Threshold)

	for _, clone := range report.Duplicates {
		// jscpd names the files relative to where it ran, the module root.
		first, second := filepath.ToSlash(clone.FirstFile.Name), filepath.ToSlash(clone.SecondFile.Name)
		paths := []string{first, second}
		slices.Sort(paths)

		result.Items = append(result.Items, Item{
			Code:    "duplicate",
			Message: fmt.Sprintf("%d lines duplicated with %s:%d", clone.Lines, second, clone.SecondFile.StartLoc.Line),
			Path:    first,
			Line:    clone.FirstFile.StartLoc.Line,
			Column:  clone.FirstFile.StartLoc.Column,
			Fingerprint: baseline.Fingerprint(duplicatesName, "duplicate",
				strings.Join(paths, "|"), strings.Join(strings.Fields(clone.Fragment), " ")),
		})
	}

	againstBaseline(&result, env.Baseline)

	if _, recorded := env.Baseline.Section(duplicatesName); !recorded {
		result.Status = StatusPassed
		if percentage > env.Config.Duplicates.Threshold {
			result.Status = StatusFindings
		}
	}

	return result
}
