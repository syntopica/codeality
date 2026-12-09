/** The part of vitest's JSON reporter output the audit reads. */
export type VitestJsonReport = {
  testResults: {
    name: string
    startTime: number
    endTime: number
    status: string
    assertionResults?: {
      fullName: string
      status: string
      meta?: { codealityRetryCount?: number }
      duration?: number | null
    }[]
  }[]
}
