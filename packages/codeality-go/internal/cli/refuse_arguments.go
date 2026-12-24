package cli

import (
	"errors"
	"fmt"
)

var errUnexpectedArgument = errors.New("unexpected argument")

// refuseArguments returns an error when a command that works on the module it
// runs in was given something else to work on: the report would be about
// another module than the one named.
func refuseArguments(command string, positional []string) error {
	if len(positional) == 0 {
		return nil
	}

	return fmt.Errorf("%w %q: %s works on the whole module; run it without one from the directory that holds go.mod",
		errUnexpectedArgument, positional[0], command)
}
