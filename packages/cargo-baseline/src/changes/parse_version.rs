/// Reads a `major.minor.patch` prefix; anything after the third number is ignored.
pub fn parse_version(text: &str) -> Option<(u64, u64, u64)> {
    let mut numbers = text
        .split(|c: char| !c.is_ascii_digit())
        .take(3)
        .map(|part| part.parse::<u64>().ok());
    Some((numbers.next()??, numbers.next()??, numbers.next()??))
}

#[cfg(test)]
mod tests {
    use super::parse_version;

    #[test]
    fn reads_three_numbers() {
        assert_eq!(parse_version("0.12.3"), Some((0, 12, 3)));
        assert_eq!(parse_version("1.2.3-rc.1"), Some((1, 2, 3)));
    }

    #[test]
    fn rejects_fewer_than_three() {
        assert_eq!(parse_version("1.2"), None);
        assert_eq!(parse_version(""), None);
    }
}
