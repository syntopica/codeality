package cli

import (
	"fmt"

	"github.com/syntopica/codeality/packages/codeality-go/internal/exitcode"
	"github.com/syntopica/codeality/packages/codeality-go/internal/scaffold"
)

// applyPlan writes the plan. Conflicts left unwritten keep the exit code of
// a plan that has them. The count is not printed next to JSON lines.
func applyPlan(app *App, plan *scaffold.Plan, force, asJSON bool) exitcode.Code {
	written, err := plan.Apply(force)
	if err != nil {
		return app.refuse(err, exitcode.Infrastructure)
	}

	if !asJSON {
		app.print(fmt.Sprintf("wrote %d files\n", len(written)))
	}

	if plan.Conflicts() > 0 && !force {
		return exitcode.Config
	}

	return exitcode.Clean
}
