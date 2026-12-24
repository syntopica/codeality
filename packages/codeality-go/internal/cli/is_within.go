package cli

import "strings"

// isWithin reports whether the file at name is root or sits below it.
func isWithin(name, root string) bool {
	return root == "." || name == root || strings.HasPrefix(name, root+"/")
}
