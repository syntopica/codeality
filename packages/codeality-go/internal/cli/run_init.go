package cli

import (
	"flag"
	"os"

	"github.com/syntopica/codeality/packages/codeality-go/internal/exitcode"
	"github.com/syntopica/codeality/packages/codeality-go/internal/scaffold"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// runInit is "init": it prints what it would do, and does it under
// --apply. A file that differs from what init owns is never replaced
// without --force.
func runInit(app *App, args []string) exitcode.Code {
	set := flag.NewFlagSet("init", flag.ContinueOnError)
	set.SetOutput(app.Stderr)

	checkOnly := set.Bool("check", false, "write nothing, also with --apply; exit 2 on a conflict, not on a missing file")
	apply := set.Bool("apply", false, "write the files")
	force := set.Bool("force", false, "with --apply, also replace the files that differ")
	asJSON := set.Bool("json", false, "print one JSON object per planned file")
	withCI := set.Bool("ci", false, "also plan the module's job in .github/workflows/codeality.yml")

	given, err := parseFlags(set, args)
	if err != nil {
		return exitcode.Config
	}

	if err = refuseArguments("init", given); err != nil {
		return app.refuse(err, exitcode.Config)
	}

	if _, err = source.ModulePath(os.DirFS(app.Dir)); err != nil {
		return app.refuse(err, exitcode.Config)
	}

	plan, err := scaffold.NewPlan(app.Dir, *withCI)
	if err != nil {
		return app.refuse(err, exitcode.Infrastructure)
	}

	if code := printPlan(app, plan, *asJSON); code != exitcode.Clean {
		return code
	}

	if *apply && !*checkOnly {
		return applyPlan(app, plan, *force, *asJSON)
	}

	if plan.Conflicts() > 0 {
		return exitcode.Config
	}

	return exitcode.Clean
}
