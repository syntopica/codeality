package cli

import (
	"fmt"

	"github.com/syntopica/codeality/packages/codeality-go/internal/exitcode"
	"github.com/syntopica/codeality/packages/codeality-go/internal/scaffold"
)

// printPlan prints one line per planned file, as text or as JSON.
func printPlan(app *App, plan *scaffold.Plan, asJSON bool) exitcode.Code {
	for index := range plan.Files {
		planned := &plan.Files[index]
		line := fmt.Sprintf("%-9s %s (%s)\n", planned.Disposition, planned.Path, planned.Detail)

		if asJSON {
			encoded, err := plan.RenderJSON(planned, app.Dir)
			if err != nil {
				return app.refuse(err, exitcode.Infrastructure)
			}

			line = encoded
		}

		app.print(line)
	}

	return exitcode.Clean
}
