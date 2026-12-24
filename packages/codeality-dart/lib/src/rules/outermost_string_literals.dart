import 'package:analyzer/dart/ast/ast.dart';
import 'package:analyzer/dart/ast/visitor.dart';

/// Every string literal not nested in another one, so adjacent strings are
/// visited once as a whole. A literal inside an interpolated expression is an
/// argument of its own, not part of the text around it, so it counts too.
final class OutermostStringLiterals extends RecursiveAstVisitor<void> {
  final List<StringLiteral> found = [];

  @override
  void visitAdjacentStrings(AdjacentStrings node) {
    found.add(node);
    for (final part in node.strings) {
      // Not the part itself: a query split over the parts is one finding.
      if (part is StringInterpolation) super.visitStringInterpolation(part);
    }
  }

  @override
  void visitSimpleStringLiteral(SimpleStringLiteral node) => found.add(node);

  @override
  void visitStringInterpolation(StringInterpolation node) {
    found.add(node);
    super.visitStringInterpolation(node);
  }
}
