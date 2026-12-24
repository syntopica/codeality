package baseline

// Entry is one current finding as [Classify] compares it with the recorded
// ones.
type Entry struct {
	Code        string
	Fingerprint string
	// Aliases are the fingerprints an earlier version may have recorded this
	// finding under.
	Aliases []string
}
