package config

// Duplicates tunes the clone detector of the duplicates gate stage.
type Duplicates struct {
	MinTokens int     `yaml:"min-tokens"`
	Threshold float64 `yaml:"threshold"`
}

func (d Duplicates) validate() error {
	if !isPercentage(d.Threshold) {
		return &InvalidError{Reason: "duplicates.threshold must be between 0 and 100"}
	}

	// jscpd finds nothing with 0 and the stage would pass without a look.
	if d.MinTokens < 1 {
		return &InvalidError{Reason: "duplicates.min-tokens must be at least 1; " +
			"to accept any amount of duplicates set duplicates.threshold to 100"}
	}

	return nil
}
