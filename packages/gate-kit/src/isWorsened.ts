import type { BaselineMeasurement } from './BaselineMeasurement.js'

/**
 * Whether any current measurement exceeds the recorded one of the same metric
 * and context by more than its tolerance. A context the recorded metric does not
 * name had no such finding when it was accepted, so its value is compared with
 * 0. An entry recorded without the metric, or a metric with no tolerance, is
 * not compared.
 */
export const isWorsened = (
  current: BaselineMeasurement[],
  recorded: BaselineMeasurement[] | undefined,
  toleranceOf: (metric: string) => number | undefined,
): boolean =>
  current.some((measurement) => {
    const tolerance = toleranceOf(measurement.metric)
    if (tolerance === undefined) return false
    const accepted = recorded?.filter(
      (record) => record.metric === measurement.metric,
    )
    if (!accepted?.length) return false
    const before = accepted.find(
      (record) => record.context === measurement.context,
    )
    return measurement.observed - (before?.observed ?? 0) > tolerance
  })
