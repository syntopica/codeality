package config

// isPercentage is false for NaN too, which YAML can spell and no comparison
// with a measured share would ever fail.
func isPercentage(value float64) bool {
	return value >= 0 && value <= 100
}
