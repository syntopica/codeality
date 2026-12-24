use crate::engine::diagnostic::Diagnostic;
use crate::engine::print_lines::print_lines;

pub(super) fn print_diagnostics(errors: &[Diagnostic], tips: &[Diagnostic]) -> std::io::Result<()> {
    let total = format!("baseline: {} errors, {} tips", errors.len(), tips.len());
    let errors = errors.iter().map(ToString::to_string);
    let tips = tips.iter().map(ToString::to_string);
    print_lines(errors.chain([String::new()]).chain(tips).chain([total]))
}
