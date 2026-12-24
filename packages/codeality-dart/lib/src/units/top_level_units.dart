import 'package:analyzer/dart/ast/ast.dart';

import 'counted_names.dart';
import 'extension_target.dart';
import 'is_paired_setter.dart';
import 'is_stateful_widget.dart';
import 'member_names.dart';
import 'state_targets.dart';
import 'supertype_names.dart';
import 'unit.dart';

/// The counted units of [unit]. A `State<W>` class joins the unit of the
/// stateful widget `W` declared beside it, a direct subtype joins the unit of
/// its sealed class, which Dart keeps in the same library, an extension joins
/// the unit of the type it extends, and a setter joins its getter; everything
/// else is a unit of its own.
List<Unit> topLevelUnits(CompilationUnit unit) {
  final members = unit.declarations;
  final statefulWidgets = {
    for (final member in members)
      if (isStatefulWidget(member)) ...memberNames(member),
  };
  final sealedClasses = {
    for (final member in members)
      if (member is ClassDeclaration && member.sealedKeyword != null)
        ...memberNames(member),
  };
  final declaredTypes = {
    for (final member in members)
      if (member is! ExtensionDeclaration &&
          member is! FunctionDeclaration &&
          member is! TopLevelVariableDeclaration)
        ...memberNames(member),
  };
  return [
    for (final member in members)
      if (!stateTargets(member).any(statefulWidgets.contains) &&
          !supertypeNames(member).any(sealedClasses.contains) &&
          !declaredTypes.contains(extensionTarget(member)) &&
          !isPairedSetter(member, members))
        for (final name in countedNames(member)) Unit(name, member),
  ];
}
