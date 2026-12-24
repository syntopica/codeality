package baseline

// Classification is the result of comparing current findings with a
// recorded section.
type Classification struct {
	// States holds StateNew or StateKnown for each entry given.
	States []State
	New    int
	Known  int
	// Resolved counts recorded findings that no longer occur. Reporting
	// them is what stops dead debt being carried forever.
	Resolved int
}

// Classify compares entries, in order, with a recorded section. One that is not
// [Recordable] is always new, also when an earlier version recorded it.
func Classify(section map[string]int, entries []Entry) Classification {
	remaining := make(map[string]int, len(section))
	result := Classification{States: make([]State, 0, len(entries))}

	for fingerprint, count := range section {
		remaining[fingerprint] = count
		result.Resolved += count
	}

	for _, entry := range entries {
		if !Recordable(entry.Code) || remaining[entry.Fingerprint] == 0 {
			result.States = append(result.States, StateNew)
			result.New++

			continue
		}

		remaining[entry.Fingerprint]--
		result.States = append(result.States, StateKnown)
		result.Known++
		result.Resolved--
	}

	return result
}
