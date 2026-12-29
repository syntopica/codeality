import semver from 'semver'

const { Range, subset } = semver

/**
 * Whether `asked` admits nothing above `floor` that `value` shuts out, such as
 * a newer major than the one a caret value keeps.
 */
export function staysUnder(asked, floor, value) {
  const aboveFloor = new Range(asked).set
    .map((all) => [`>=${floor}`, ...all.map((one) => one.value)].join(' '))
    .join(' || ')
  return subset(aboveFloor, value)
}
