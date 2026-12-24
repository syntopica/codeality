use std::fmt::Display;
use std::io::{BufWriter, ErrorKind, Write};

/// Prints one line per item on stdout.
///
/// A reader that closes the pipe early (`| head -1`) has read all it wants, so
/// that ends the printing and is no error: `println!` panics there, and the
/// exit code would no longer say what the command found.
pub fn print_lines(lines: impl IntoIterator<Item = impl Display>) -> std::io::Result<()> {
    let mut out = BufWriter::new(std::io::stdout().lock());
    let written = lines
        .into_iter()
        .try_for_each(|line| writeln!(out, "{line}"))
        .and_then(|()| out.flush());
    match written {
        Err(error) if error.kind() == ErrorKind::BrokenPipe => Ok(()),
        other => other,
    }
}
