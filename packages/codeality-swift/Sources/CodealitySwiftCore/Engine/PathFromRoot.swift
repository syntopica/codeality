/// [path] as reached from [root], both absolute, with a `..` for each directory
/// to leave: the spelling a root such as `../Shared` gives the files below it.
func pathFromRoot(_ path: String, _ root: String) -> String {
  let target = path.split(separator: "/")
  let start = root.split(separator: "/")
  let shared = zip(target, start).prefix { $0 == $1 }.count
  let up = Array(repeating: "..", count: start.count - shared)
  return (up + target.dropFirst(shared).map(String.init)).joined(separator: "/")
}
