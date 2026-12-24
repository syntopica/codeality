package scaffold

import "strings"

// indent counts the leading spaces of line.
func indent(line string) int {
	return len(line) - len(strings.TrimLeft(line, " "))
}
