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
		fingerprint, known := recordedAs(remaining, &entry)
		if !known {
			result.States = append(result.States, StateNew)
			result.New++

			continue
		}

		remaining[fingerprint]--
		result.States = append(result.States, StateKnown)
		result.Known++
		result.Resolved--
	}

	return result
}

// recordedAs returns the fingerprint under which entry still has a recorded
// finding to use up.
func recordedAs(remaining map[string]int, entry *Entry) (fingerprint string, known bool) {
	if !Recordable(entry.Code) {
		return "", false
	}

	if remaining[entry.Fingerprint] > 0 {
		return entry.Fingerprint, true
	}

	for _, alias := range entry.Aliases {
		if remaining[alias] > 0 {
			return alias, true
		}
	}

	return "", false
}
