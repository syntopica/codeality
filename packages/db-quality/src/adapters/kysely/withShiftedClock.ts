/** Runs `work` with `Date` 401 days, 1 h, 2 min, 3 s and 4 ms ahead, so any part of the current time reads differently. */
export const withShiftedClock = async <T>(
  work: () => Promise<T>,
): Promise<T> => {
  const RealDate = Date
  const now = (): number => RealDate.now() + 34_650_123_004
  globalThis.Date = new Proxy(RealDate, {
    apply: () => new RealDate(now()).toString(),
    construct: (target, args: unknown[], newTarget) =>
      Reflect.construct(
        target,
        args.length === 0 ? [now()] : args,
        newTarget,
      ) as Date,
    get: (target, key): unknown =>
      key === 'now' ? now : Reflect.get(target, key),
  })
  try {
    return await work()
  } finally {
    globalThis.Date = RealDate
  }
}
