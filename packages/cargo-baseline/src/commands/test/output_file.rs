use std::fs::File;
use std::io::{Read, Seek};

use tempfile::NamedTempFile;

/// Where a test binary writes one of its streams. A file and not a pipe: a
/// pipe ends only when every process that inherited it has ended, and a test
/// may leave a server running.
pub struct OutputFile {
    writer: File,
    reader: File,
}

impl OutputFile {
    /// A file without a name, so nothing is left behind however the run ends.
    pub fn new() -> std::io::Result<Self> {
        let named = NamedTempFile::new()?;
        // Opened again, because a clone would share its position with the
        // process that is still writing.
        let reader = named.reopen()?;
        Ok(Self {
            writer: named.into_file(),
            reader,
        })
    }

    /// The handle to give the process.
    pub fn writer(&self) -> std::io::Result<File> {
        self.writer.try_clone()
    }

    /// What was written so far, up to its length at this moment: a process that
    /// goes on writing does not keep the reader.
    pub fn text(&mut self) -> std::io::Result<String> {
        let length = self.reader.metadata()?.len();
        let mut bytes = Vec::new();
        self.reader.rewind()?;
        (&self.reader).take(length).read_to_end(&mut bytes)?;
        Ok(String::from_utf8_lossy(&bytes).into_owned())
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use std::io::Write;

    use super::*;

    #[test]
    fn reading_does_not_move_the_writer() {
        let mut file = OutputFile::new().unwrap();
        let mut writer = file.writer().unwrap();
        writer.write_all(b"one ").unwrap();
        assert_eq!(file.text().unwrap(), "one ");
        writer.write_all(b"two").unwrap();
        assert_eq!(file.text().unwrap(), "one two");
    }
}
