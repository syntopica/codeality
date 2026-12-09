// The JSON reporter serializes test metadata but omits diagnostic retry counts.
export default class RetryReporter {
  onTestCaseResult(test) {
    const retries = test.diagnostic()?.retryCount ?? 0
    test.meta().codealityRetryCount = retries
  }
}
